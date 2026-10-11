# preventDefault vs stopPropagation inside Next.js Link with Radix UI portals

**Date:** 2026-02-18
**Tags:** #nextjs #radix-ui #react #event-handling

## Symptoms

Clicking the delete (trash) button on a TaskCard triggered a full page navigation
to `/tasks/:id` and then a logout redirect to `/login`. The AlertDialog confirmation
never appeared. The delete API call was never made.

## Diagnostic

1. TaskCard is wrapped in `<Link href={/tasks/${id}}>` (renders as `<a>`)
2. The delete button with AlertDialogTrigger is inside this `<a>` tag
3. Initial fix used `e.preventDefault()` only — dialog wouldn't close (Radix checks `defaultPrevented`)
4. Second fix used `e.stopPropagation()` only — native `<a>` navigation fired
5. Navigation caused full page reload → AuthGuard re-ran `checkAuth()` → appeared as logout

## Root Cause

Three interacting behaviors:

### 1. `stopPropagation()` does NOT prevent native `<a>` navigation
`e.stopPropagation()` prevents React synthetic event bubbling (so Link's onClick
handler doesn't fire). But the native DOM event already bubbled through the `<a>`
element. Since nobody called `preventDefault()`, the browser follows the href.

### 2. `preventDefault()` on Radix AlertDialogAction prevents dialog close
Radix UI checks `event.defaultPrevented` in AlertDialogAction and AlertDialogCancel.
If `preventDefault()` was called, the dialog stays open. This is documented Radix
behavior for "controlled" close prevention.

### 3. React portal events bubble through the React tree, not the DOM tree
AlertDialogContent renders in a Radix portal (`document.body`). In DOM, it's outside
the `<a>` tag. But React's synthetic event system bubbles events through the
**component tree**, so clicks inside the portal still reach the parent `<Link>`.

## Solution

Different handling for elements INSIDE vs OUTSIDE the `<a>` tag in DOM:

```tsx
// Trigger button — INSIDE <a> in DOM
// Needs both: preventDefault (stop <a> navigation) + stopPropagation (stop React bubbling)
<AlertDialogTrigger asChild>
  <Button onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
  }}>
    <Trash2 />
  </Button>
</AlertDialogTrigger>

// Content — OUTSIDE <a> in DOM (portal), but inside in React tree
// Only needs stopPropagation (no native <a> to prevent)
<AlertDialogContent onClick={(e) => e.stopPropagation()}>
  {/* Cancel and Action — no special handling needed */}
  {/* They're inside portal, Content already stops propagation */}
  {/* Do NOT use preventDefault here — it prevents Radix from closing the dialog */}
  <AlertDialogCancel>Cancel</AlertDialogCancel>
  <AlertDialogAction onClick={() => doAction()}>
    Confirm
  </AlertDialogAction>
</AlertDialogContent>
```

## Prevention

When placing interactive elements (buttons, dialogs, dropdowns) inside a Next.js
`<Link>` wrapper:

1. **Always use both** `e.preventDefault()` + `e.stopPropagation()` on trigger
   elements that are inside the `<a>` tag in the DOM
2. **Never use** `e.preventDefault()` on Radix action/cancel buttons — it prevents
   the dialog from closing
3. **Use only** `e.stopPropagation()` on portal content containers to block React
   synthetic event bubbling to the Link
4. **Consider refactoring:** If a card has many interactive elements, move the Link
   inside the card (e.g., on the title only) instead of wrapping the entire card
