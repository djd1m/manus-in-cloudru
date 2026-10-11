# Cloud.ru design source profile

Source inspected 2026-10-12: `/Users/dpzhechkov/Downloads/Copilot/agent-ui/src/styles/globals.css`, base tokens and typography. This is a token reference, not evidence of a deployed product or a license to redistribute fonts.

| Role | Observed value |
| --- | --- |
| Brand/action | #26D07C; hover #1FB96D |
| Surfaces | #FFFFFF; #FAFAFA; #F5F5F5 |
| Text | #222222; secondary #4E4E4E; subtle #999999 |
| Borders | #D9D9D9; subtle #EEEEEE |
| Radii | control 6px; card 8px; panel 12px |
| Elevation | restrained 1–6px soft shadows; primarily flat borders |
| Typography | source SB Sans Display; implementation system sans fallback |

Use green as a restrained primary action/accent with dark text; white/neutral panels and compact readable type. Source references mono fonts; use system mono for logs. Do not copy bundled proprietary fonts. Essential text must meet readable contrast; #999 is for nonessential decoration, not errors or labels. Keep keyboard focus visible, label forms, announce save/error states. Russian user flows: sign in → task list/composer → task activity/result/artifacts, and personal FM settings. Display actual execution mode and actionable empty/error states. Desktop and narrow-screen browser checks should verify no clipped controls or horizontal overflow.
