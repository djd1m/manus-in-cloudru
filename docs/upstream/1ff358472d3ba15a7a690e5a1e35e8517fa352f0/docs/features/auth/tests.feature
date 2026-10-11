Feature: Authentication

  Scenario: Successful registration
    Given a new user with valid email, password, and name
    When they POST /api/auth/register
    Then they receive 201 with user info and a session cookie

  Scenario: Duplicate email registration
    Given a user already exists with email "dup@example.com"
    When another user tries to register with the same email
    Then they receive 409 EMAIL_TAKEN

  Scenario: Invalid registration data
    Given invalid email or password shorter than 8 characters
    When they POST /api/auth/register
    Then they receive 400 VALIDATION_ERROR

  Scenario: Successful login
    Given a registered user with email "user@example.com" and password "correctpass"
    When they POST /api/auth/login with correct credentials
    Then they receive 200 with user info and a session cookie

  Scenario: Wrong password login
    Given a registered user
    When they POST /api/auth/login with wrong password
    Then they receive 401 INVALID_CREDENTIALS

  Scenario: Unknown email login
    Given no user exists with email "nonexistent@example.com"
    When they POST /api/auth/login with that email
    Then they receive 401 INVALID_CREDENTIALS

  Scenario: Login rate limiting
    Given 5 login attempts from the same IP within 5 minutes
    When a 6th attempt is made
    Then they receive 429 RATE_LIMIT_EXCEEDED with Retry-After header

  Scenario: Get current user
    Given an authenticated user with valid session cookie
    When they GET /api/auth/me
    Then they receive 200 with their user info

  Scenario: Get current user without session
    Given no session cookie is provided
    When they GET /api/auth/me
    Then they receive 401 UNAUTHORIZED

  Scenario: Logout
    Given an authenticated user
    When they POST /api/auth/logout
    Then they receive 200 and the session cookie is cleared
    And subsequent requests with the old cookie return 401

  Scenario: Task creation requires auth
    Given no session cookie
    When they POST /api/tasks
    Then they receive 401 UNAUTHORIZED

  Scenario: Task access ownership check
    Given user A owns a task
    When user B tries to GET /api/tasks/:id
    Then they receive 403 FORBIDDEN

  Scenario: Task access by owner
    Given user A owns a task
    When user A tries to GET /api/tasks/:id
    Then they receive 200 with task details
