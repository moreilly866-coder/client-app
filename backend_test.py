import requests
import sys
import json
from datetime import datetime, timezone, timedelta

class ChaplainEMRTester:
    def __init__(self, base_url="https://pastoral-emr.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.chaplain_token = None
        self.client_token = None
        self.chaplain_user = None
        self.client_user = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)

            success = response.status_code == expected_status
            
            if success:
                self.log_test(name, True)
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_detail = response.json()
                    error_msg += f" - {error_detail}"
                except:
                    error_msg += f" - {response.text[:200]}"
                self.log_test(name, False, error_msg)
                return False, {}

        except requests.exceptions.RequestException as e:
            self.log_test(name, False, f"Request failed: {str(e)}")
            return False, {}

    def test_api_root(self):
        """Test API root endpoint"""
        return self.run_test("API Root", "GET", "", 200)

    def test_register_chaplain(self):
        """Test chaplain registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        chaplain_data = {
            "email": f"chaplain_{timestamp}@test.com",
            "password": "TestPass123!",
            "first_name": "Test",
            "last_name": "Chaplain",
            "role": "chaplain"
        }
        
        success, response = self.run_test(
            "Register Chaplain",
            "POST",
            "auth/register",
            200,
            data=chaplain_data
        )
        
        if success and 'access_token' in response:
            self.chaplain_token = response['access_token']
            self.chaplain_user = response['user']
            return True
        return False

    def test_register_client(self):
        """Test client registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        client_data = {
            "email": f"client_{timestamp}@test.com",
            "password": "TestPass123!",
            "first_name": "Test",
            "last_name": "Client",
            "role": "client"
        }
        
        success, response = self.run_test(
            "Register Client",
            "POST",
            "auth/register",
            200,
            data=client_data
        )
        
        if success and 'access_token' in response:
            self.client_token = response['access_token']
            self.client_user = response['user']
            return True
        return False

    def test_login_chaplain(self):
        """Test chaplain login"""
        if not self.chaplain_user:
            return False
            
        login_data = {
            "email": self.chaplain_user['email'],
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "Login Chaplain",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        return success and 'access_token' in response

    def test_get_current_user(self):
        """Test getting current user info"""
        if not self.chaplain_token:
            return False
            
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "users/me",
            200,
            token=self.chaplain_token
        )
        
        return success and 'email' in response

    def test_dashboard_stats_chaplain(self):
        """Test chaplain dashboard stats"""
        if not self.chaplain_token:
            return False
            
        success, response = self.run_test(
            "Chaplain Dashboard Stats",
            "GET",
            "dashboard/stats",
            200,
            token=self.chaplain_token
        )
        
        expected_keys = ['total_clients', 'upcoming_sessions', 'active_prayer_requests']
        if success:
            for key in expected_keys:
                if key not in response:
                    self.log_test("Dashboard Stats Structure", False, f"Missing key: {key}")
                    return False
            self.log_test("Dashboard Stats Structure", True)
        
        return success

    def test_dashboard_stats_client(self):
        """Test client dashboard stats"""
        if not self.client_token:
            return False
            
        success, response = self.run_test(
            "Client Dashboard Stats",
            "GET",
            "dashboard/stats",
            200,
            token=self.client_token
        )
        
        expected_keys = ['upcoming_sessions', 'active_prayer_requests']
        if success:
            for key in expected_keys:
                if key not in response:
                    self.log_test("Client Dashboard Stats Structure", False, f"Missing key: {key}")
                    return False
            self.log_test("Client Dashboard Stats Structure", True)
        
        return success

    def test_get_clients_chaplain(self):
        """Test getting clients as chaplain"""
        if not self.chaplain_token:
            return False
            
        return self.run_test(
            "Get Clients (Chaplain)",
            "GET",
            "clients",
            200,
            token=self.chaplain_token
        )[0]

    def test_get_sessions_chaplain(self):
        """Test getting sessions as chaplain"""
        if not self.chaplain_token:
            return False
            
        return self.run_test(
            "Get Sessions (Chaplain)",
            "GET",
            "sessions",
            200,
            token=self.chaplain_token
        )[0]

    def test_get_prayer_requests_chaplain(self):
        """Test getting prayer requests as chaplain"""
        if not self.chaplain_token:
            return False
            
        return self.run_test(
            "Get Prayer Requests (Chaplain)",
            "GET",
            "prayer-requests",
            200,
            token=self.chaplain_token
        )[0]

    def test_unauthorized_access(self):
        """Test unauthorized access to protected endpoints"""
        success, _ = self.run_test(
            "Unauthorized Dashboard Access",
            "GET",
            "dashboard/stats",
            401
        )
        return success

    def test_invalid_login(self):
        """Test login with invalid credentials"""
        invalid_data = {
            "email": "nonexistent@test.com",
            "password": "wrongpassword"
        }
        
        success, _ = self.run_test(
            "Invalid Login",
            "POST",
            "auth/login",
            401,
            data=invalid_data
        )
        return success

    def test_duplicate_registration(self):
        """Test duplicate email registration"""
        if not self.chaplain_user:
            return False
            
        duplicate_data = {
            "email": self.chaplain_user['email'],
            "password": "TestPass123!",
            "first_name": "Duplicate",
            "last_name": "User",
            "role": "chaplain"
        }
        
        success, _ = self.run_test(
            "Duplicate Registration",
            "POST",
            "auth/register",
            400,
            data=duplicate_data
        )
        return success

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting Chaplain EMR Backend Tests")
        print("=" * 50)
        
        # Basic API tests
        self.test_api_root()
        
        # Authentication tests
        self.test_register_chaplain()
        self.test_register_client()
        self.test_login_chaplain()
        self.test_get_current_user()
        
        # Dashboard tests
        self.test_dashboard_stats_chaplain()
        self.test_dashboard_stats_client()
        
        # Data access tests
        self.test_get_clients_chaplain()
        self.test_get_sessions_chaplain()
        self.test_get_prayer_requests_chaplain()
        
        # Security tests
        self.test_unauthorized_access()
        self.test_invalid_login()
        self.test_duplicate_registration()
        
        # Print summary
        print("\n" + "=" * 50)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("❌ Some tests failed")
            return 1

def main():
    tester = ChaplainEMRTester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())