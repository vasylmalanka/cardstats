export const unprovenTypeSelectors = [
  { selector: "TSUnknownKeyword", message: "Give it its real type. For outside data, parse it with a zod schema." },
  {
    selector: "CallExpression[callee.property.name=/^(first|all|raw|run|json)$/][typeArguments]",
    message: "This type argument is an unchecked claim. Drop it and parse the result with a zod schema.",
  },
];
