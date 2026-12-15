/**
 * Renders the Mermaid diagrams that remark-mermaid leaves in the page.
 *
 * Mermaid is only downloaded on pages that have a diagram. It runs on the
 * first load, after every Swup navigation, and again when the light/dark mode
 * changes, so the diagram always matches the page.
 */

const SELECTOR = ".mermaid-diagram";

let mermaidModule: Promise<typeof import("mermaid")> | undefined;
let renderCount = 0;

function isDark(): boolean {
	return document.documentElement.classList.contains("dark");
}

async function renderDiagrams(): Promise<void> {
	const diagrams = document.querySelectorAll<HTMLElement>(SELECTOR);
	if (diagrams.length === 0) return;

	mermaidModule ??= import("mermaid");
	const mermaid = (await mermaidModule).default;
	mermaid.initialize({
		startOnLoad: false,
		securityLevel: "strict",
		theme: isDark() ? "dark" : "default",
		fontFamily: "Roboto, sans-serif",
	});

	for (const diagram of diagrams) {
		// Keep the original source: rendering replaces the text with an SVG.
		diagram.dataset.source ??= diagram.textContent ?? "";
		try {
			renderCount += 1;
			const { svg } = await mermaid.render(
				`mermaid-svg-${renderCount}`,
				diagram.dataset.source,
			);
			diagram.innerHTML = svg;
			diagram.dataset.rendered = "true";
		} catch (error) {
			console.error("Mermaid could not render a diagram:", error);
		}
	}
}

function setup(): void {
	renderDiagrams();

	if (window.swup?.hooks) {
		window.swup.hooks.on("page:view", renderDiagrams);
	} else {
		document.addEventListener("swup:enable", () =>
			window.swup.hooks.on("page:view", renderDiagrams),
		);
	}

	// The theme switch toggles the "dark" class on <html>.
	let dark = isDark();
	new MutationObserver(() => {
		if (isDark() === dark) return;
		dark = isDark();
		renderDiagrams();
	}).observe(document.documentElement, {
		attributes: true,
		attributeFilter: ["class"],
	});
}

setup();
