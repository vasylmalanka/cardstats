const message =
  "The extension and the crawl only read Cardmarket. Listen for the Owner's own action, or read the page they opened. If the site has to be changed, the Owner does it by hand.";
const actions = "/^(click|submit|requestSubmit|dispatchEvent)$/";

export const cardmarketActionSelectors = [
  { selector: `CallExpression[callee.property.name=${actions}]`, message },
  { selector: "CallExpression[callee.name='dispatchEvent']", message },
  { selector: `CallExpression[callee.property.value=${actions}]`, message },
];
