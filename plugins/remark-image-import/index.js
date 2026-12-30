import fs from "node:fs";
import path from "path";
import crypto from "crypto";
import { visit } from "unist-util-visit";
import { u } from "unist-builder";

const STATIC_QUERY =
  "?w=320;480;720;1024;1360;1600&withoutEnlargement&format=webp&quality=72&as=picture";
const ANIMATED_QUERY = "?animated";
const VIDEO_QUERY = "?video";

function isAnimatedImage(filePath) {
  if (/\.gif$/i.test(filePath)) return true;
  if (!/\.webp$/i.test(filePath) || !fs.existsSync(filePath)) return false;

  // Animated WebP files carry a VP8X header chunk at byte 12 with bit 1 (0x02) set at byte 20.
  const header = Buffer.alloc(24);
  const fd = fs.openSync(filePath, "r");
  try {
    const bytesRead = fs.readSync(fd, header, 0, 24, 0);
    return (
      bytesRead >= 21 &&
      header.toString("ascii", 0, 4) === "RIFF" &&
      header.toString("ascii", 8, 16) === "WEBPVP8X" &&
      (header[20] & 0x02) !== 0
    );
  } finally {
    fs.closeSync(fd);
  }
}

function generateAlphabetHash(filePath) {
  const hash = crypto.createHash("md5").update(filePath).digest("hex");
  const alphabet = "abcdefghijklmnopqrstuvwxyz";
  const hashLength = hash.length;
  let alphabetHash = "";

  for (let i = 0; i < hashLength; i += 2) {
    const hexValue = hash.slice(i, i + 2);
    const index = parseInt(hexValue, 16) % alphabet.length;
    alphabetHash += alphabet[index];
  }

  return alphabetHash;
}

function createImport(importName, moduleName) {
  return {
    type: "mdxjsEsm",
    value: "",
    data: {
      estree: {
        type: "Program",
        sourceType: "module",
        body: [
          {
            type: "ImportDeclaration",
            specifiers: [
              {
                type: "ImportDefaultSpecifier",
                local: { type: "Identifier", name: importName },
              },
            ],
            source: { type: "Literal", value: moduleName },
          },
        ],
      },
    },
  };
}

const remarkImageImport = () => (tree, file) => {
  let dir;

  const filePath = file.history[0];

  if (filePath) {
    const parsedPath = path.parse(filePath);
    dir = parsedPath.dir;
  }

  visit(tree, "image", (node, index, parent) => {
    if (node.url.startsWith("./images/")) {
      const resolvedPath = path.resolve(dir, node.url);
      const query = /\.mp4$/i.test(resolvedPath)
        ? VIDEO_QUERY
        : isAnimatedImage(resolvedPath)
          ? ANIMATED_QUERY
          : STATIC_QUERY;
      const imagePath = resolvedPath + query;
      const importName = generateAlphabetHash(imagePath);
      const importNode = createImport(importName, imagePath);

      tree.children.push(importNode);

      const jsxNode = u("mdxJsxFlowElement", {
        name: "img",
        attributes: [
          {
            type: "mdxJsxAttribute",
            name: "src",
            value: {
              type: "mdxJsxAttributeValueExpression",
              data: {
                estree: {
                  type: "Program",
                  body: [
                    {
                      type: "ExpressionStatement",
                      expression: {
                        type: "Identifier",
                        name: `${importName}`,
                      },
                    },
                  ],
                  sourceType: "module",
                  comments: [],
                },
              },
            },
          },
          {
            type: "mdxJsxAttribute",
            name: "alt",
            value: node?.alt || "",
          },
        ],
        children: [],
      });
      // PostImage renders a figure. Browsers close a paragraph before a figure
      // when parsing static HTML, so give these paragraphs a block container.
      if (parent.type === "paragraph") {
        parent.data = { ...parent.data, hName: "div" };
      }
      parent.children[index] = jsxNode;
    }
  });

  return tree;
};

export default remarkImageImport;
