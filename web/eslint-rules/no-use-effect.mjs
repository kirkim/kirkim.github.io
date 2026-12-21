// React의 useEffect 사용을 기본 금지하는 프로젝트 로컬 규칙.
//
// 이름만 보지 않고 "react"에서 온 바인딩인지 scope로 확인한다. 검출 범위:
//   - import { useEffect } / import { useEffect as alias } from "react" → 그 바인딩의 모든 값 참조
//   - import React / import * as R from "react" → R.useEffect, R["useEffect"]
//   - const R = require("react") / const { useEffect[: alias] } = require("react")
//   - const { useEffect[: alias] } = R  (R이 위 import/require로 만든 react 바인딩일 때만)
//   - require("react").useEffect
//   - export { useEffect [as alias] } from "react"  (재노출 지점 보고)
// 임의 재할당(const X = React)·동적 속성(R[name]) 같은 데이터 흐름은 추적하지 않는다.
//
// 외부 시스템 동기화가 필요한 effect만 바로 위에서 한 줄 해제한다(사유는 작성 규약):
//   // eslint-disable-next-line project/no-use-effect -- <외부 시스템 동기화 사유>

const HOOK = "useEffect";

function isReactSource(node) {
  return node?.type === "Literal" && node.value === "react";
}

function isStaticHookProperty(member) {
  const { property, computed } = member;
  if (!computed) return property.type === "Identifier" && property.name === HOOK;
  if (property.type === "Literal") return property.value === HOOK;
  if (property.type === "TemplateLiteral") {
    return property.expressions.length === 0 && property.quasis[0].value.cooked === HOOK;
  }
  return false;
}

/** @type {import("eslint").Rule.RuleModule} */
const rule = {
  meta: {
    type: "problem",
    docs: { description: "React useEffect 기본 금지 (외부 시스템 동기화만 사유와 함께 예외)" },
    schema: [],
    messages: {
      forbidden:
        "useEffect는 기본 금지입니다. 외부 시스템 동기화가 꼭 필요하면 바로 위에 `// eslint-disable-next-line project/no-use-effect -- <사유>`를 적으세요.",
    },
  },
  create(context) {
    const { sourceCode } = context;
    const hookVars = new Set(); // useEffect 자체를 가리키는 바인딩
    const reactVars = new Set(); // react 모듈(default/namespace/require)을 가리키는 바인딩

    function isRequireReact(node, scopeNode) {
      if (
        node?.type !== "CallExpression" ||
        node.callee.type !== "Identifier" ||
        node.callee.name !== "require" ||
        !isReactSource(node.arguments[0])
      ) {
        return false;
      }
      // 로컬에서 require를 다시 선언했다면 CommonJS require가 아니다.
      let scope = sourceCode.getScope(scopeNode);
      while (scope) {
        const v = scope.set.get("require");
        if (v && v.defs.length > 0) return false;
        scope = scope.upper;
      }
      return true;
    }

    function variableFor(declNode, idNode) {
      return sourceCode.getDeclaredVariables(declNode).find((v) =>
        v.identifiers.includes(idNode),
      );
    }

    // const { useEffect[: alias] } = ... 에서 useEffect를 받는 바인딩들
    function hookVarsInPattern(declarator) {
      const result = [];
      for (const prop of declarator.id.properties) {
        if (prop.type !== "Property" || prop.computed) continue;
        const key = prop.key.type === "Identifier" ? prop.key.name : prop.key.value;
        if (key !== HOOK) continue;
        const target = prop.value.type === "AssignmentPattern" ? prop.value.left : prop.value;
        if (target.type !== "Identifier") continue;
        const variable = variableFor(declarator, target);
        if (variable) result.push(variable);
      }
      return result;
    }

    // const { useEffect } = R 의 R이 가리키는 변수 (선언 순서와 무관하게 Program:exit에서 해석)
    function resolvedVariable(identifier) {
      const ref = sourceCode
        .getScope(identifier)
        .references.find((r) => r.identifier === identifier);
      return ref?.resolved ?? null;
    }

    const pendingPatterns = []; // { declarator } — init이 Identifier인 구조 분해

    return {
      ImportDeclaration(node) {
        if (!isReactSource(node.source) || node.importKind === "type") return;
        for (const spec of node.specifiers) {
          if (spec.importKind === "type") continue;
          const variable = variableFor(spec, spec.local);
          if (!variable) continue;
          if (spec.type === "ImportSpecifier") {
            const imported =
              spec.imported.type === "Identifier" ? spec.imported.name : spec.imported.value;
            if (imported === HOOK) hookVars.add(variable);
          } else {
            reactVars.add(variable); // default, namespace
          }
        }
      },

      ExportNamedDeclaration(node) {
        if (!isReactSource(node.source) || node.exportKind === "type") return;
        for (const spec of node.specifiers) {
          if (spec.exportKind === "type") continue;
          const local = spec.local.type === "Identifier" ? spec.local.name : spec.local.value;
          if (local === HOOK) context.report({ node: spec, messageId: "forbidden" });
        }
      },

      VariableDeclarator(node) {
        if (node.id.type === "ObjectPattern" && node.init?.type === "Identifier") {
          pendingPatterns.push(node);
          return;
        }
        if (!isRequireReact(node.init, node)) return;
        if (node.id.type === "Identifier") {
          const variable = variableFor(node, node.id);
          if (variable) reactVars.add(variable);
          return;
        }
        if (node.id.type !== "ObjectPattern") return;
        for (const variable of hookVarsInPattern(node)) hookVars.add(variable);
      },

      MemberExpression(node) {
        if (isStaticHookProperty(node) && isRequireReact(node.object, node)) {
          context.report({ node, messageId: "forbidden" });
        }
      },

      "Program:exit"() {
        for (const declarator of pendingPatterns) {
          if (!reactVars.has(resolvedVariable(declarator.init))) continue;
          for (const variable of hookVarsInPattern(declarator)) hookVars.add(variable);
        }
        for (const variable of hookVars) {
          for (const ref of variable.references) {
            if (ref.init || ref.isValueReference === false) continue;
            context.report({ node: ref.identifier, messageId: "forbidden" });
          }
        }
        for (const variable of reactVars) {
          for (const ref of variable.references) {
            if (ref.init || ref.isValueReference === false) continue;
            const parent = ref.identifier.parent;
            if (
              parent?.type === "MemberExpression" &&
              parent.object === ref.identifier &&
              isStaticHookProperty(parent)
            ) {
              context.report({ node: parent, messageId: "forbidden" });
            }
          }
        }
      },
    };
  },
};

export default rule;
