Feature: Database persistence layer

  Scenario: Task creation persists to database
    Given a TaskRepository backed by PrismaClient
    When I create a task with text "analyse data" and template null
    Then a TaskRecord is returned with status "pending"
    And the record has a valid UUID id
    And createdAt is set to current time

  Scenario: Task retrieval includes events
    Given a task exists in the database
    And 3 events have been added to it
    When I call getById with the task id
    Then the returned record includes 3 events ordered by sequence

  Scenario: Event buffer caps at 500
    Given a task exists in the database
    When I add 600 events to the task
    Then only 500 events are stored

  Scenario: Status transitions persist
    Given a task exists with status "pending"
    When I update status to "executing"
    Then getById returns status "executing"

  Scenario: Task completion sets timestamp
    Given a task exists with status "executing"
    When I call complete on the task
    Then status is "completed"
    And completedAt is set to current time

  Scenario: Task failure sets timestamp
    Given a task exists with status "executing"
    When I call fail on the task
    Then status is "failed"
    And completedAt is set to current time

  Scenario: Unknown task IDs are handled gracefully
    Given no task exists with id "00000000-0000-0000-0000-ffffffffffff"
    When I call updateStatus, addEvent, complete, fail, setError, setArtifacts
    Then no errors are thrown

  Scenario: Execute task uses async repository
    Given a TaskRepository mock and a sandbox that yields events
    When executeTask runs
    Then status transitions through creating_sandbox → executing → completed
    And events are buffered via addEvent
    And artifacts are set from artifacts_ready event
