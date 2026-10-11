# db-core — Pseudocode

## PrismaClient Singleton
```
globalPrisma = globalThis.prisma
if globalPrisma exists:
  return globalPrisma
else:
  client = new PrismaClient(log: dev ? [query,warn,error] : [warn,error])
  if not production: globalThis.prisma = client
  return client
```

## TaskRepository.create(userId, text, template)
```
task = prisma.task.create({
  userId, inputText: text, template, status: 'pending'
})
return taskToRecord(task)
```

## TaskRepository.addEvent(taskId, event)
```
count = prisma.taskEvent.count(where: taskId)
if count >= 500: return  // buffer cap
prisma.taskEvent.create({
  taskId, sequence: count, type: event.type, data: event.data
})
```

## TaskRepository.getById(id)
```
task = prisma.task.findUnique(id, include: events ordered by sequence)
if not found: return undefined
return taskToRecord(task, task.events)
```

## taskToRecord(task, events)
```
map Task + TaskEvent[] → TaskRecord {
  id, text: inputText, template, status, createdAt, completedAt,
  error, sessionId, artifacts (JSON), events (mapped from TaskEvent[])
}
```
