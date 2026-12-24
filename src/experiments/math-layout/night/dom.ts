export function svg<K extends keyof SVGElementTagNameMap>(parent: Element, tag: K,
  attributes: Readonly<Record<string,string | number>> = {}, label?: string) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  if (label !== undefined) element.textContent = label;
  parent.append(element);
  return element;
}

export function button(parent: Element, text: string, action: () => void) {
  const node = document.createElement("button");
  node.type = "button";
  node.textContent = text;
  node.onclick = action;
  parent.append(node);
  return node;
}

export function number(value: number, precision = 2) {
  return String(Number(value.toFixed(precision))).replace("-", "−");
}
