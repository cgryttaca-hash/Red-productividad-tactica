const paths={
 eventos:'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4 M9 15l2 2 4-4',
 calendario:'M4 5h16v16H4z M4 9h16 M8 3v4 M16 3v4 M8 13h1 M12 13h1 M16 13h1 M8 17h1 M12 17h1',
 minuta:'M6 3h10l3 3v15H6z M15 3v5h4 M4 7h3 M4 12h3 M4 17h3 M10 12h5 M10 16h4',
 agenda_movil:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2Z M10 5h4 M11 19h2 M9 12l2 2 4-4',
 system:'M4 3h12l4 4v14H4z M15 3v5h5 M8 12l5 5 M13 12l-5 5 M16 12h1 M16 16h1',
 control:'M4 5h4 M12 5h8 M4 12h10 M18 12h2 M4 19h2 M10 19h10 M8 3h4v4H8z M14 10h4v4h-4z M6 17h4v4H6z',
 cumpleanos:'M3 10h18v11H3z M2 10V7h20v3 M12 7v14 M12 7Q4 7 6 3Q9 0 12 7Q15 0 18 3Q20 7 12 7',
 administracion:'M12 2l8 4v6q0 6-8 10-8-4-8-10V6z M8 12l3 3 5-6',
 arrow:'M5 12h14 M13 6l6 6-6 6',exit:'M10 3H4v18h6 M9 12h12 M16 7l5 5-5 5',
 key:'M14 12a5 5 0 1 0-2-2L3 19v2h4v-3h3z M17 7h.1',moon:'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',
 user:'M16 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0M4 21v-2a8 6 0 0 1 16 0v2Z'
};
export const icon=(name,size=24)=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[name]||paths.control)+'"/></svg>';
export const paths101=paths;