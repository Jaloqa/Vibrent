export const DEMO_PASSWORD = "Demo1234!";

export interface DemoLogin {
  key: string;
  email: string;
  displayName: string;
  scenario: string;
}

export const DEMO_LOGINS: DemoLogin[] = [
  {
    key: "ola",
    email: "ola@demo.vibrent.pl",
    displayName: "Ola",
    scenario: "Przegląda wydarzenia, czeka na akceptację Kuby",
  },
  {
    key: "kuba",
    email: "kuba@demo.vibrent.pl",
    displayName: "Kuba",
    scenario: "Organizator z oczekującymi zgłoszeniami",
  },
  {
    key: "julia",
    email: "julia@demo.vibrent.pl",
    displayName: "Julia",
    scenario: "Organizuje spacer i wieczór gier",
  },
  {
    key: "tomek",
    email: "tomek@demo.vibrent.pl",
    displayName: "Tomek",
    scenario: "Organizator z zaakceptowaną uczestniczką",
  },
  {
    key: "marta",
    email: "marta@demo.vibrent.pl",
    displayName: "Marta",
    scenario: "Zaakceptowana na wydarzeniu Tomka",
  },
  {
    key: "natalia",
    email: "natalia@demo.vibrent.pl",
    displayName: "Natalia",
    scenario: "Organizuje trening i imprezę",
  },
  {
    key: "bartek",
    email: "bartek@demo.vibrent.pl",
    displayName: "Bartek",
    scenario: "Zgłoszenie oczekujące u Kuby",
  },
  {
    key: "admin",
    email: "admin@demo.vibrent.pl",
    displayName: "Administrator",
    scenario: "Panel administratora: blokady kont i odwoływanie wydarzeń",
  },
];
