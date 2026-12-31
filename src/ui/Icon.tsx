const paths = {
  route: "M6 6h12M6 18h12M18 6a3 3 0 1 0 0 6H6a3 3 0 1 0 0 6M3 6a2 2 0 1 1 4 0 2 2 0 1 1-4 0M17 15l3 3-3 3",
  tools: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  history: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5m4 0v5l3 2",
  help: "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0m6-3a3 3 0 1 1 5 2l-2 2v.5m0 3v.1",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  right: "m9 6 6 6-6 6",
  plus: "M5 12h14M12 5v14",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 5v2",
  mail: "M3 5h18v14H3zM3 6l9 7 9-7",
  notes: "M6 3h9l4 4v14H6zM14 3v5h5M9 12h7m-7 4h5",
  search: "M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0m12 5 6 6",
  plan: "M3 6h18v15H3zM7 3v6m10-6v6M3 11h18m-13 5 2 2 5-5",
  settings: "M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  tick: "m5 12 4 4L19 6",
  bulb: "M9 18h6m-5 3h4M9 15C9 13 5 12 5 8a7 7 0 0 1 14 0c0 4-4 5-4 7Z",
  copy: "M8 8h12v13H8zM4 16V3h12",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" stroke="currentColor"
    fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
