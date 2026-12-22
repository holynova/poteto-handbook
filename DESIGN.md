# Design System — Poteto Field Manual

## Visual Direction

Clean master-detail reference interface modeled after Apple Notes and Linear: content and spatial hierarchy replace eyebrows, taglines, helper copy, and nested boxes.

## Tokens

| Role | Light (`:root`) | Dark (`[data-theme="dark"]`) |
| --- | --- | --- |
| Canvas (`--bg`) | `#FFFFFF` | `#0B0C0F` |
| Sidebar (`--bg-sidebar`) | `#F7F7F8` | `#111216` |
| Subtle surface (`--bg-subtle`) | `#F3F4F6` | `#16181F` |
| Active selection (`--bg-active`) | `#E6E8EC` | `#232732` |
| Primary ink (`--ink`) | `#111318` | `#F3F4F6` |
| Body ink (`--ink-body`) | `#2C313A` | `#CBD0D8` |
| Muted ink (`--ink-muted`) | `#5C6370` | `#8B929E` |
| Hairline (`--border`) | `#E5E7EB` | `#20232B` |
| Accent (`--accent`) | `#4F46E5` | `#818CF8` |
| Success (`--success`) | `#15803D` | `#22C55E` |
| Star (`--star`) | `#D97706` | `#FBBF24` |

## Typography

- **UI / Reading voice**: `-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Inter", system-ui, sans-serif`
- **Code / Prompt voice**: `ui-monospace, "SF Mono", SFMono-Regular, Menlo, Monaco, Consolas, monospace`
- **Scale**: `clamp(1.375rem, 2.2vw, 1.625rem)` note heading (`650`, `-0.02em`), `15px` primary prose (`1.7` line-height, `68ch` max measure), `13.5px` list title & code blocks, `12px` secondary metadata & controls.

## Layout & Interaction

- **Desktop (`>= 860px`)**: `344px` sidebar rail + `1fr` independent-scroll reading pane (`100dvh`), separated by `1px solid var(--border)`.
- **Mobile (`<= 859px`)**: Two-view master-detail (`data-view="list" | "detail"`), synced to `#item-<id>` history entries, `44px` minimum touch targets.
- **Shortcuts**: `⌘K` / `/` focuses search, `↑` / `↓` navigates notes, `Esc` clears search or returns to mobile list.

## Hard Bans

- No eyebrows/kickers above headings, taglines, stat pills, or helper sentences.
- No nested cards or colored thick `border-left` callouts.
- No full-list `innerHTML` re-renders on copy or favorite interactions.
