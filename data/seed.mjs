
// Fictional demo sign-in. Every demo account uses the same published demo password.
export const DEMO_PASSWORD = "Demo@2026";
export const accounts = [
  { id:"manager", email:"management@qs-demo.example", name:"Nadia Demo", role:"management", office:null, label:"Management Viewer" },
  { id:"coordinator", email:"coordinator@qs-demo.example", name:"Samir Demo", role:"coordinator", office:null, label:"QS Coordinator" },
  { id:"registrar", email:"registrar@qs-demo.example", name:"Rania Demo", role:"department", office:"Registrar", label:"Focal Person · Registrar" },
  { id:"oric", email:"oric@qs-demo.example", name:"Omar Demo", role:"department", office:"ORIC", label:"Focal Person · ORIC" },
  { id:"hr", email:"hr@qs-demo.example", name:"Huma Demo", role:"department", office:"HR", label:"Focal Person · HR" },
  { id:"career", email:"career@qs-demo.example", name:"Kamran Demo", role:"department", office:"Career and Alumni", label:"Focal Person · Career and Alumni" },
  { id:"sustainability", email:"sustainability@qs-demo.example", name:"Sara Demo", role:"department", office:"Sustainability and Estates", label:"Focal Person · Sustainability and Estates" }
];
export const indicators = [
  ["AR","Academic Reputation",30], ["CPF","Citations per Faculty",20],
  ["ER","Employer Reputation",15], ["EO","Employment Outcomes",5],
  ["FSR","Faculty Student Ratio",10], ["IFR","International Faculty Ratio",5],
  ["IRN","International Research Network",5], ["ISR","International Student Ratio",5],
  ["ISD","International Student Diversity",0], ["SUS","Sustainability",5]
];
// Assignment 1, Section 11.2: QS lens, required evidence and proposed BU owner office per indicator.
export const indicatorInfo = {
  AR:  { lens:"Research and Discovery", evidence:"QS academic survey source and approved contact process", owners:["ORIC"] },
  CPF: { lens:"Research and Discovery", evidence:"Institution-linked citation extract and faculty count for the period", owners:["ORIC","HR"] },
  ER:  { lens:"Employability and Outcomes", evidence:"QS employer survey source and approved employer contact process", owners:["Career and Alumni"] },
  EO:  { lens:"Employability and Outcomes", evidence:"Graduate outcomes and alumni impact evidence", owners:["Career and Alumni"] },
  FSR: { lens:"Learning Experience", evidence:"Faculty and student counts using edition-specific definitions", owners:["HR","Registrar"] },
  IFR: { lens:"Global Engagement", evidence:"International and total faculty counts", owners:["HR"] },
  IRN: { lens:"Global Engagement", evidence:"International research collaborations and affiliation records", owners:["ORIC"] },
  ISR: { lens:"Global Engagement", evidence:"International and total student counts", owners:["Registrar"] },
  ISD: { lens:"Global Engagement", evidence:"Breakdown of international students by country or territory", owners:["Registrar"] },
  SUS: { lens:"Sustainability", evidence:"Institutional sustainability records and evidence", owners:["Sustainability and Estates"] }
};
// QS methodology weights per edition (Assignment 1 RK2: weights belong to an edition).
// null = indicator not part of that edition's methodology. Verify against the QS methodology page.
const before2024 = { AR:40, CPF:20, ER:10, EO:null, FSR:20, IFR:5, IRN:null, ISR:5, ISD:null, SUS:null };
const from2024 = { AR:30, CPF:20, ER:15, EO:5, FSR:10, IFR:5, IRN:5, ISR:5, ISD:null, SUS:5 };
export const editionWeights = { 2023: before2024, 2024: from2024, 2025: from2024, 2026: { ...from2024, ISD:0 } };
export const results = [
  [2023,"1201–1400",24.1,[24,0,33,null,32,12,null,10,null,null]],
  [2024,"1001–1200",28.6,[29,null,39,23,38,15,34,14,null,25]],
  [2025,"901–950",35.8,[36,29,49,31,44,18,42,17,null,31]],
  [2026,"801–850",40.2,[41,34,55,36,49,22,46,20,null,35]]
];

