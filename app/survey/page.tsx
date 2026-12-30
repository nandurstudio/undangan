import { redirect } from "next/navigation";

export default function SurveyIndexRedirect() {
  redirect("/s/preview");
}
