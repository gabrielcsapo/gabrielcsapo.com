import React from "react";
import Prism from "prismjs";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import "prismjs/components/prism-bash";

function renderTokens(tokens: Prism.TokenStream): React.ReactNode {
  if (typeof tokens === "string") return tokens;
  const parts = Array.isArray(tokens) ? tokens : [tokens];
  return parts.map((token, index) => {
    if (typeof token === "string") return token;
    const classes = ["token", token.type, token.alias].flat().filter(Boolean);
    return (
      <span key={index} className={classes.join(" ")}>
        {renderTokens(token.content)}
      </span>
    );
  });
}

type CodeBlockProps = {
  children?: string | string[];
  code?: string;
  language?: string;
  title?: string;
};

export default function CodeBlock({ children, code, language = "", title }: CodeBlockProps) {
  const source = [code ?? children].flat().join("").trim();
  const grammar = Prism.languages[language.replace(/^language-/, "").toLowerCase()];
  const highlighted = grammar ? renderTokens(Prism.tokenize(source, grammar)) : source;

  return (
    <div className="code-block">
      {title && <div className="code-title">{title}</div>}
      <button type="button" className="code-copy">
        Copy
      </button>
      <pre>{highlighted}</pre>
    </div>
  );
}
