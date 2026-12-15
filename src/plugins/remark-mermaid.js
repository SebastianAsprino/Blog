import { visit } from "unist-util-visit";

/**
 * Turns ```mermaid code blocks into <div class="mermaid-diagram"> holding the
 * diagram source as text, so Expressive Code leaves them alone and the client
 * script (src/scripts/mermaid.ts) can render them as SVG.
 */
export function remarkMermaid() {
	return (tree) => {
		visit(tree, "code", (node, index, parent) => {
			if (node.lang !== "mermaid" || !parent || index === undefined) return;
			parent.children[index] = {
				type: "mermaidDiagram",
				data: {
					hName: "div",
					hProperties: { className: ["mermaid-diagram"] },
				},
				children: [{ type: "text", value: node.value }],
			};
		});
	};
}
