import type { MaterialItem, SkillNode, ContentIndexPage } from './types';
export const SKILL_NODES: SkillNode[] = [
  {
    "id": "ppj-skill-1",
    "subject": "PPJ",
    "code": "PPJ.1",
    "title": "Output",
    "chapter": "1. Output",
    "priority": "P1",
    "summary": "Dodaj 4 i 6."
  },
  {
    "id": "ppj-skill-2",
    "subject": "PPJ",
    "code": "PPJ.2",
    "title": "Integer literals",
    "chapter": "2. Integer literals",
    "priority": "P1",
    "summary": "11 + 3 = 14."
  },
  {
    "id": "ppj-skill-3",
    "subject": "PPJ",
    "code": "PPJ.3",
    "title": "Integer arithmetic",
    "chapter": "3. Integer arithmetic",
    "priority": "P1",
    "summary": "Dzielenie całkowite daje 3, reszta 2."
  },
  {
    "id": "ppj-skill-4",
    "subject": "PPJ",
    "code": "PPJ.4",
    "title": "Conditions",
    "chapter": "4. Conditions",
    "priority": "P1",
    "summary": "12 jest podzielne przez 4."
  },
  {
    "id": "ppj-skill-5",
    "subject": "PPJ",
    "code": "PPJ.5",
    "title": "Loops",
    "chapter": "5. Loops",
    "priority": "P1",
    "summary": "Pętla wypisuje 1, 2, 3 bez separatorów."
  },
  {
    "id": "ppj-skill-6",
    "subject": "PPJ",
    "code": "PPJ.6",
    "title": "Arrays",
    "chapter": "6. Arrays",
    "priority": "P1",
    "summary": "Indeks 1 oznacza drugi element."
  },
  {
    "id": "ppj-skill-7",
    "subject": "PPJ",
    "code": "PPJ.7",
    "title": "Nested loops",
    "chapter": "7. Nested loops",
    "priority": "P2",
    "summary": "Dwa razy trzy to sześć znaków."
  },
  {
    "id": "ppj-skill-8",
    "subject": "PPJ",
    "code": "PPJ.8",
    "title": "Methods",
    "chapter": "8. Methods",
    "priority": "P2",
    "summary": "Metoda zwraca 7 razy 2."
  },
  {
    "id": "am-skill-1",
    "subject": "AM",
    "code": "AM.1",
    "title": "Domains",
    "chapter": "1. Domains",
    "priority": "P1",
    "summary": "Wielomian jest określony na całej osi rzeczywistej."
  },
  {
    "id": "am-skill-2",
    "subject": "AM",
    "code": "AM.2",
    "title": "Sequences",
    "chapter": "2. Sequences",
    "priority": "P1",
    "summary": "Podstaw n = 4."
  },
  {
    "id": "am-skill-3",
    "subject": "AM",
    "code": "AM.3",
    "title": "Limits",
    "chapter": "3. Limits",
    "priority": "P1",
    "summary": "Funkcja ciągła: podstaw 2."
  },
  {
    "id": "am-skill-4",
    "subject": "AM",
    "code": "AM.4",
    "title": "Continuity",
    "chapter": "4. Continuity",
    "priority": "P1",
    "summary": "Podstaw x = 3."
  },
  {
    "id": "am-skill-5",
    "subject": "AM",
    "code": "AM.5",
    "title": "Derivatives",
    "chapter": "5. Derivatives",
    "priority": "P1",
    "summary": "Pochodna to 3x^2; dla 2 daje 12."
  },
  {
    "id": "am-skill-6",
    "subject": "AM",
    "code": "AM.6",
    "title": "Monotonicity",
    "chapter": "6. Monotonicity",
    "priority": "P1",
    "summary": "Współczynnik kierunkowy 2 jest dodatni."
  },
  {
    "id": "am-skill-7",
    "subject": "AM",
    "code": "AM.7",
    "title": "Extrema",
    "chapter": "7. Extrema",
    "priority": "P2",
    "summary": "Kwadrat jest najmniejszy, gdy x-4=0."
  },
  {
    "id": "am-skill-8",
    "subject": "AM",
    "code": "AM.8",
    "title": "Integrals",
    "chapter": "8. Integrals",
    "priority": "P2",
    "summary": "Stała 3 razy długość przedziału 2."
  },
  {
    "id": "am-skill-9",
    "subject": "AM",
    "code": "AM.9",
    "title": "Approximation",
    "chapter": "9. Approximation",
    "priority": "P2",
    "summary": "Pochodna 2x w punkcie 2 to 4."
  }
];
export const CANONICAL_PPJ_MATERIALS: Omit<MaterialItem, 'sha256'>[] = [
  {
    "id": "demo-ppj-1",
    "subject": "PPJ",
    "filename": "demo-ppj-1.txt",
    "path": "notes/demo-ppj-1.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  },
  {
    "id": "demo-ppj-2",
    "subject": "PPJ",
    "filename": "demo-ppj-2.txt",
    "path": "notes/demo-ppj-2.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  },
  {
    "id": "demo-ppj-3",
    "subject": "PPJ",
    "filename": "demo-ppj-3.txt",
    "path": "notes/demo-ppj-3.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  },
  {
    "id": "demo-ppj-4",
    "subject": "PPJ",
    "filename": "demo-ppj-4.txt",
    "path": "notes/demo-ppj-4.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  },
  {
    "id": "demo-ppj-5",
    "subject": "PPJ",
    "filename": "demo-ppj-5.txt",
    "path": "notes/demo-ppj-5.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  },
  {
    "id": "demo-ppj-6",
    "subject": "PPJ",
    "filename": "demo-ppj-6.txt",
    "path": "notes/demo-ppj-6.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  },
  {
    "id": "demo-ppj-7",
    "subject": "PPJ",
    "filename": "demo-ppj-7.txt",
    "path": "notes/demo-ppj-7.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  },
  {
    "id": "demo-ppj-8",
    "subject": "PPJ",
    "filename": "demo-ppj-8.txt",
    "path": "notes/demo-ppj-8.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  }
];
export const CANONICAL_AM_MATERIALS: Omit<MaterialItem, 'sha256'>[] = [
  {
    "id": "demo-am-1",
    "subject": "AM",
    "filename": "demo-am-1.txt",
    "path": "notes/demo-am-1.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  },
  {
    "id": "demo-am-2",
    "subject": "AM",
    "filename": "demo-am-2.txt",
    "path": "notes/demo-am-2.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  },
  {
    "id": "demo-am-3",
    "subject": "AM",
    "filename": "demo-am-3.txt",
    "path": "notes/demo-am-3.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  },
  {
    "id": "demo-am-4",
    "subject": "AM",
    "filename": "demo-am-4.txt",
    "path": "notes/demo-am-4.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  },
  {
    "id": "demo-am-5",
    "subject": "AM",
    "filename": "demo-am-5.txt",
    "path": "notes/demo-am-5.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  },
  {
    "id": "demo-am-6",
    "subject": "AM",
    "filename": "demo-am-6.txt",
    "path": "notes/demo-am-6.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  },
  {
    "id": "demo-am-7",
    "subject": "AM",
    "filename": "demo-am-7.txt",
    "path": "notes/demo-am-7.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  },
  {
    "id": "demo-am-8",
    "subject": "AM",
    "filename": "demo-am-8.txt",
    "path": "notes/demo-am-8.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  },
  {
    "id": "demo-am-9",
    "subject": "AM",
    "filename": "demo-am-9.txt",
    "path": "notes/demo-am-9.txt",
    "type": "TEXT",
    "role": "EXERCISE",
    "roleLabel": "Autorski przykład demonstracyjny",
    "pageCount": 1
  }
];
export const CANONICAL_NESTED_JAVA_MATERIALS: Omit<MaterialItem, 'sha256'>[] = [];
export const DEMO_PAGES: ContentIndexPage[] = [
  {
    "id": "demo-ppj-1-p-1",
    "sourceId": "demo-ppj-1",
    "subject": "PPJ",
    "filename": "demo-ppj-1.txt",
    "pageNumber": 1,
    "text": "Output\nSystem.out.println(4 + 6);\nDodaj 4 i 6.",
    "mathVerified": true
  },
  {
    "id": "demo-ppj-2-p-1",
    "sourceId": "demo-ppj-2",
    "subject": "PPJ",
    "filename": "demo-ppj-2.txt",
    "pageNumber": 1,
    "text": "Integer literals\nSystem.out.println(0xB + 0b11);\n11 + 3 = 14.",
    "mathVerified": true
  },
  {
    "id": "demo-ppj-3-p-1",
    "sourceId": "demo-ppj-3",
    "subject": "PPJ",
    "filename": "demo-ppj-3.txt",
    "pageNumber": 1,
    "text": "Integer arithmetic\nSystem.out.println(17 / 5 + 17 % 5);\nDzielenie całkowite daje 3, reszta 2.",
    "mathVerified": true
  },
  {
    "id": "demo-ppj-4-p-1",
    "sourceId": "demo-ppj-4",
    "subject": "PPJ",
    "filename": "demo-ppj-4.txt",
    "pageNumber": 1,
    "text": "Conditions\nint n = 12; if (n % 4 == 0) System.out.println(\"YES\");\n12 jest podzielne przez 4.",
    "mathVerified": true
  },
  {
    "id": "demo-ppj-5-p-1",
    "sourceId": "demo-ppj-5",
    "subject": "PPJ",
    "filename": "demo-ppj-5.txt",
    "pageNumber": 1,
    "text": "Loops\nfor (int i = 1; i < 4; i++) System.out.print(i);\nPętla wypisuje 1, 2, 3 bez separatorów.",
    "mathVerified": true
  },
  {
    "id": "demo-ppj-6-p-1",
    "sourceId": "demo-ppj-6",
    "subject": "PPJ",
    "filename": "demo-ppj-6.txt",
    "pageNumber": 1,
    "text": "Arrays\nint[] a = {8, 2, 6}; System.out.println(a[1]);\nIndeks 1 oznacza drugi element.",
    "mathVerified": true
  },
  {
    "id": "demo-ppj-7-p-1",
    "sourceId": "demo-ppj-7",
    "subject": "PPJ",
    "filename": "demo-ppj-7.txt",
    "pageNumber": 1,
    "text": "Nested loops\nfor(int i=0;i<2;i++) for(int j=0;j<3;j++) System.out.print(\"X\");\nDwa razy trzy to sześć znaków.",
    "mathVerified": true
  },
  {
    "id": "demo-ppj-8-p-1",
    "sourceId": "demo-ppj-8",
    "subject": "PPJ",
    "filename": "demo-ppj-8.txt",
    "pageNumber": 1,
    "text": "Methods\nstatic int twice(int x) { return x * 2; } // inside main: System.out.println(twice(7));\nMetoda zwraca 7 razy 2.",
    "mathVerified": true
  },
  {
    "id": "demo-am-1-p-1",
    "sourceId": "demo-am-1",
    "subject": "AM",
    "filename": "demo-am-1.txt",
    "pageNumber": 1,
    "text": "Domains\nx^2\nWielomian jest określony na całej osi rzeczywistej.",
    "mathVerified": true
  },
  {
    "id": "demo-am-2-p-1",
    "sourceId": "demo-am-2",
    "subject": "AM",
    "filename": "demo-am-2.txt",
    "pageNumber": 1,
    "text": "Sequences\na_n=2n+1, a_4\nPodstaw n = 4.",
    "mathVerified": true
  },
  {
    "id": "demo-am-3-p-1",
    "sourceId": "demo-am-3",
    "subject": "AM",
    "filename": "demo-am-3.txt",
    "pageNumber": 1,
    "text": "Limits\nlim_{x→2}(3x+1)\nFunkcja ciągła: podstaw 2.",
    "mathVerified": true
  },
  {
    "id": "demo-am-4-p-1",
    "sourceId": "demo-am-4",
    "subject": "AM",
    "filename": "demo-am-4.txt",
    "pageNumber": 1,
    "text": "Continuity\nf(x)=x+5, f(3)\nPodstaw x = 3.",
    "mathVerified": true
  },
  {
    "id": "demo-am-5-p-1",
    "sourceId": "demo-am-5",
    "subject": "AM",
    "filename": "demo-am-5.txt",
    "pageNumber": 1,
    "text": "Derivatives\nf(x)=x^3, f'(2)\nPochodna to 3x^2; dla 2 daje 12.",
    "mathVerified": true
  },
  {
    "id": "demo-am-6-p-1",
    "sourceId": "demo-am-6",
    "subject": "AM",
    "filename": "demo-am-6.txt",
    "pageNumber": 1,
    "text": "Monotonicity\nf(x)=2x+1: rosnąca czy malejąca?\nWspółczynnik kierunkowy 2 jest dodatni.",
    "mathVerified": true
  },
  {
    "id": "demo-am-7-p-1",
    "sourceId": "demo-am-7",
    "subject": "AM",
    "filename": "demo-am-7.txt",
    "pageNumber": 1,
    "text": "Extrema\nf(x)=(x-4)^2: x minimum\nKwadrat jest najmniejszy, gdy x-4=0.",
    "mathVerified": true
  },
  {
    "id": "demo-am-8-p-1",
    "sourceId": "demo-am-8",
    "subject": "AM",
    "filename": "demo-am-8.txt",
    "pageNumber": 1,
    "text": "Integrals\n∫_0^2 3 dx\nStała 3 razy długość przedziału 2.",
    "mathVerified": true
  },
  {
    "id": "demo-am-9-p-1",
    "sourceId": "demo-am-9",
    "subject": "AM",
    "filename": "demo-am-9.txt",
    "pageNumber": 1,
    "text": "Approximation\nf(x)=x^2, linearyzacja przy x=2: współczynnik kierunkowy\nPochodna 2x w punkcie 2 to 4.",
    "mathVerified": true
  }
];
