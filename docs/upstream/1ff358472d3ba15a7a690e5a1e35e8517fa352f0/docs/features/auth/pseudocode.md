# Auth Pseudocode

## Register
```
parse & validate body (email, password, name)
normalize email to lowercase
check if user exists → 409
hash password with Argon2id
create user in DB
create Lucia session
set session cookie
return 201 { id, email, name, plan }
```

## Login
```
parse & validate body (email, password)
check login rate limit → 429
increment rate limit counter
find user by email
if not found → hash dummy password (constant-time) → 401
verify password → 401 if invalid
create Lucia session
set session cookie
return 200 { id, email, name, plan }
```

## Auth Middleware
```
read session cookie from request
if no cookie → set user=null, session=null
validate session via Lucia
populate request.user, request.session
if session.fresh → refresh cookie
```

## Authenticate PreHandler
```
if !request.user → 401
```

## Task Ownership
```
load task by id
if task.userId !== request.user.id → 403
```
