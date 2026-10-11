# BDD Test Scenarios: api-core
# Language: en
# Format: Gherkin

Feature: Task Creation
  As a platform user
  I want to submit a task via POST /api/tasks
  So that the agent starts working on it

  Background:
    Given the API server is running
    And the sandbox manager is mocked

  # --- Happy path ---

  Scenario: Create a task successfully
    Given the user has not exceeded the rate limit
    When the user sends POST /api/tasks with body:
      """
      {
        "text": "Найди топ-10 Python библиотек для анализа данных",
        "files": [],
        "plan": "free"
      }
      """
    Then the response status is 201
    And the response body contains a "taskId" field (UUID format)
    And the response body contains "status": "pending"
    And the response body contains a "createdAt" timestamp
    And the task store contains a record with the returned taskId

  Scenario: Create a task with file attachments
    Given the user has not exceeded the rate limit
    When the user sends POST /api/tasks with body:
      """
      {
        "text": "Проанализируй данные из файла",
        "files": [{ "name": "data.csv", "content": "bmFtZSxhZ2UK..." }],
        "plan": "starter"
      }
      """
    Then the response status is 201
    And the response body contains "status": "pending"

  # --- Validation errors ---

  Scenario: Reject task with missing text field
    When the user sends POST /api/tasks with body:
      """
      { "files": [], "plan": "free" }
      """
    Then the response status is 400
    And the response body contains "error": "VALIDATION_ERROR"
    And the response body contains validation details for the "text" field

  Scenario: Reject task with empty text
    When the user sends POST /api/tasks with body:
      """
      { "text": "", "files": [], "plan": "free" }
      """
    Then the response status is 400
    And the response body contains "error": "VALIDATION_ERROR"

  Scenario: Reject task with text exceeding 10000 characters
    When the user sends POST /api/tasks with text of 10001 characters
    Then the response status is 400
    And the response body contains "error": "VALIDATION_ERROR"

  Scenario: Reject task with invalid plan value
    When the user sends POST /api/tasks with body:
      """
      { "text": "Some task", "files": [], "plan": "enterprise" }
      """
    Then the response status is 400
    And the response body contains "error": "VALIDATION_ERROR"

  Scenario: Reject task with malformed JSON
    When the user sends POST /api/tasks with body "{ text: broken json }"
    Then the response status is 400

  # --- Rate limiting ---

  Scenario: Rate limit is enforced after 10 tasks per minute
    Given the user has already created 10 tasks within the current minute
    When the user sends POST /api/tasks with a valid body
    Then the response status is 429
    And the response body contains "error": "RATE_LIMIT_EXCEEDED"
    And the response header "Retry-After" is present and contains a positive integer

  Scenario: Rate limit resets after the window expires
    Given the user has already created 10 tasks within the previous minute
    And the 60-second rate limit window has expired
    When the user sends POST /api/tasks with a valid body
    Then the response status is 201


Feature: Task Retrieval
  As a platform user
  I want to retrieve task status via GET /api/tasks/:id
  So that I can check the progress of my task

  Background:
    Given the API server is running

  Scenario: Retrieve a pending task
    Given a task with id "task-uuid-001" exists with status "pending"
    When the user sends GET /api/tasks/task-uuid-001
    Then the response status is 200
    And the response body contains "taskId": "task-uuid-001"
    And the response body contains "status": "pending"
    And the response body contains "completedAt": null
    And the response body contains "error": null

  Scenario: Retrieve a completed task
    Given a task with id "task-uuid-002" exists with status "completed"
    And the task has a "completedAt" timestamp
    When the user sends GET /api/tasks/task-uuid-002
    Then the response status is 200
    And the response body contains "status": "completed"
    And the response body has a non-null "completedAt" field

  Scenario: Retrieve a failed task
    Given a task with id "task-uuid-003" exists with status "failed"
    And the task has an error message "Sandbox creation failed"
    When the user sends GET /api/tasks/task-uuid-003
    Then the response status is 200
    And the response body contains "status": "failed"
    And the response body contains "error": "Sandbox creation failed"

  Scenario: Retrieve a non-existent task
    When the user sends GET /api/tasks/non-existent-uuid
    Then the response status is 404
    And the response body contains "error": "TASK_NOT_FOUND"


Feature: Task Interrupt
  As a platform user
  I want to interrupt a running task via POST /api/tasks/:id/interrupt
  So that I can stop the agent when needed

  Background:
    Given the API server is running

  Scenario: Interrupt a running task successfully
    Given a task with id "task-uuid-running" exists with status "running"
    And the task has an active sandbox session
    When the user sends POST /api/tasks/task-uuid-running/interrupt
    Then the response status is 200
    And the response body contains "taskId": "task-uuid-running"
    And the response body contains "status": "interrupted"
    And the task store reflects status "interrupted" for "task-uuid-running"

  Scenario: Cannot interrupt a completed task
    Given a task with id "task-uuid-done" exists with status "completed"
    When the user sends POST /api/tasks/task-uuid-done/interrupt
    Then the response status is 409
    And the response body contains "error": "TASK_NOT_RUNNING"
    And the response body contains the current "status": "completed"

  Scenario: Cannot interrupt a pending task
    Given a task with id "task-uuid-pending" exists with status "pending"
    When the user sends POST /api/tasks/task-uuid-pending/interrupt
    Then the response status is 409
    And the response body contains "error": "TASK_NOT_RUNNING"

  Scenario: Cannot interrupt a non-existent task
    When the user sends POST /api/tasks/unknown-id/interrupt
    Then the response status is 404
    And the response body contains "error": "TASK_NOT_FOUND"


Feature: Send Message to Running Task
  As a platform user
  I want to send a follow-up message to a running task via POST /api/tasks/:id/message
  So that I can guide the agent mid-execution

  Background:
    Given the API server is running

  Scenario: Send a message to a running task successfully
    Given a task with id "task-uuid-active" exists with status "running"
    And the task has sessionId "session-abc-123"
    And the sandbox agent client is mocked to accept messages
    When the user sends POST /api/tasks/task-uuid-active/message with body:
      """
      { "text": "Сосредоточься на данных за 2024 год" }
      """
    Then the response status is 200
    And the response body contains "taskId": "task-uuid-active"
    And the response body contains "accepted": true
    And the sandbox agent client received a sendMessage call with "session-abc-123"

  Scenario: Reject message to a completed task
    Given a task with id "task-uuid-done" exists with status "completed"
    When the user sends POST /api/tasks/task-uuid-done/message with body:
      """
      { "text": "Добавь ещё раздел" }
      """
    Then the response status is 409
    And the response body contains "error": "TASK_NOT_RUNNING"

  Scenario: Reject message with empty text
    Given a task with id "task-uuid-active" exists with status "running"
    When the user sends POST /api/tasks/task-uuid-active/message with body:
      """
      { "text": "" }
      """
    Then the response status is 400
    And the response body contains "error": "VALIDATION_ERROR"

  Scenario: Reject message to non-existent task
    When the user sends POST /api/tasks/ghost-id/message with body:
      """
      { "text": "Привет" }
      """
    Then the response status is 404
    And the response body contains "error": "TASK_NOT_FOUND"


Feature: WebSocket Event Streaming
  As a platform user
  I want to subscribe to real-time events via WS /api/tasks/:id/stream
  So that I can observe the agent's progress live

  Background:
    Given the API server is running with WebSocket support

  Scenario: Connect to a running task and receive live events
    Given a task with id "task-uuid-live" exists with status "running"
    When a WebSocket client connects to ws://api/api/tasks/task-uuid-live/stream
    Then the connection is accepted
    And the client receives buffered events from the start of the task
    And when the sandbox emits an "agent_message" event, the client receives it within 100ms
    And when the sandbox emits a "task_complete" event, the WebSocket is closed with code 1000

  Scenario: Connect to a task that has already completed
    Given a task with id "task-uuid-finished" exists with status "completed"
    And the task has 3 buffered events
    When a WebSocket client connects to ws://api/api/tasks/task-uuid-finished/stream
    Then the client receives all 3 buffered events in order
    And the WebSocket is closed with code 1000 after the last event

  Scenario: Connect to a non-existent task
    When a WebSocket client connects to ws://api/api/tasks/no-such-task/stream
    Then the WebSocket is closed with code 4004

  Scenario: Multiple clients stream the same task simultaneously
    Given a task with id "task-uuid-multi" exists with status "running"
    And 3 WebSocket clients are connected to ws://api/api/tasks/task-uuid-multi/stream
    When the sandbox emits a "tool_call" event
    Then all 3 WebSocket clients receive the event

  Scenario: Client disconnect does not affect other subscribers
    Given a task with id "task-uuid-multi2" exists with status "running"
    And 2 WebSocket clients (A and B) are connected to the stream
    When client A disconnects
    And the sandbox emits an "agent_message" event
    Then client B receives the event
    And client A receives nothing


Feature: Health Check
  As an infrastructure operator
  I want to check the API server health via GET /health
  So that load balancers and monitoring can detect outages

  Scenario: Health check returns OK
    Given the API server is running
    When a client sends GET /health
    Then the response status is 200
    And the response body contains "status": "ok"
    And the response body contains a positive "uptime" number
    And the response body contains a valid ISO8601 "timestamp"
    And the response Content-Type is "application/json"

  Scenario: Health check is available without authentication
    Given no authentication headers are provided
    When a client sends GET /health
    Then the response status is 200


Feature: Task Deletion
  As a platform user
  I want to delete tasks I no longer need via DELETE /api/tasks/:id
  So that my task history stays clean

  Background:
    Given the API server is running
    And the user is authenticated

  Scenario: Delete a completed task successfully
    Given a task with id "task-uuid-done" exists with status "completed"
    And the task belongs to the authenticated user
    When the user sends DELETE /api/tasks/task-uuid-done
    Then the response status is 204
    And the task store no longer contains "task-uuid-done"

  Scenario: Cannot delete an executing task
    Given a task with id "task-uuid-exec" exists with status "executing"
    And the task belongs to the authenticated user
    When the user sends DELETE /api/tasks/task-uuid-exec
    Then the response status is 409
    And the response body contains "error": "TASK_ACTIVE"

  Scenario: Cannot delete another user's task
    Given a task with id "task-uuid-other" exists belonging to another user
    When the user sends DELETE /api/tasks/task-uuid-other
    Then the response status is 403
    And the response body contains "error": "FORBIDDEN"

  Scenario: Delete a non-existent task
    When the user sends DELETE /api/tasks/non-existent-uuid
    Then the response status is 404
    And the response body contains "error": "TASK_NOT_FOUND"
