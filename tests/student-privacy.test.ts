import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import StudentExperience from "../components/StudentExperience";
import { strings } from "../lib/i18n";

it("renders the privacy note once on the student start screen",()=>{
  const html=renderToStaticMarkup(createElement(StudentExperience));
  expect(html.split(strings.hi.audioNote)).toHaveLength(2);
  expect(html.split("BolKeSeekho")).toHaveLength(2);
});
