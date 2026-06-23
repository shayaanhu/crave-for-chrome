# Theme: Cotton & Cherry (original)

Luxury vintage palette — warm cotton background, deep cherry red accent.

## CSS tokens to paste back into `src/styles/app.css` @theme block

```css
  --color-bg:             #EBE8DB;
  --color-surface:        #F8F6EE;
  --color-ink:            #1B1716;
  --color-muted:          #5C4F4A;
  --color-muted-2:        #9B8F8A;
  --color-border:         #DDD8C8;
  --color-border-strong:  #CCC5B1;
  --color-surface-subtle: #F3F0E6;
  --color-surface-muted:  #E4E0D2;
  --color-control-hover:  #DBD6C7;
  --color-chip:           #EDEADF;

  /* Accent — cherry red */
  --color-accent:       #810100;
  --color-accent-hi:    #9E1A19;
  --color-accent-lo:    #5C0100;
  --color-accent-text:  #6D0100;
  --color-accent-soft:  #F5E2E2;

  --color-success:        #2D6A4F;
  --color-success-soft:   #E2F0E8;
  --color-success-border: #B8D8C4;
  --color-danger:         #810100;
  --color-danger-soft:    #F5E2E2;
  --color-danger-border:  #E6C4C4;
  --color-danger-border-strong: #D4A0A0;
  --color-danger-ink:     #5C0100;

  --color-price-drop:     #2D6A4F;
  --color-price-drop-soft:#E2F0E8;
  --color-price-rise:     #C0392B;
  --color-price-rise-soft:#FBEAE7;

  --font-display:  "Playfair Display Variable", Georgia, serif;
  --font-body:     "Plus Jakarta Sans Variable", system-ui, sans-serif;
  --font-mono:     "JetBrains Mono", ui-monospace, monospace;
```

## button.tsx variants to restore

```
primary:   "bg-accent text-[#EDEBDE] hover:bg-accent-hi active:bg-accent-lo active:scale-[0.98]"
secondary: "border border-border bg-surface text-ink hover:border-border-strong hover:bg-surface-subtle active:scale-[0.98]"
```

## paper-bg to restore in app.css

```css
.paper-bg {
  background-color: var(--color-bg);
}
.paper-bg > * { position: relative; z-index: 1; }
```
