# Embed Calibrate

Add the following to a blog post that permits scripts, replacing YOUR_API_HOST with the deployed Render backend origin:

```html
<script async src="https://YOUR_API_HOST/widget.js"></script>
```

The script inserts a lazy-loaded iframe. The calculator runs entirely in the browser, with no LLM calls, cookies or lead collection. Savings are illustrative scenarios based on the visitor's chosen reduction percentage. The CTA opens the full optimizer. Sites that disallow scripts can embed the /widget URL as an iframe if their policy permits it.

Verify the deployed script and iframe in an external blog before announcing.

The deployed backend exposes `/embed`, a public guide with a live preview and copyable snippet derived from SERVER_PUBLIC_URL. The landing footer links to it.
