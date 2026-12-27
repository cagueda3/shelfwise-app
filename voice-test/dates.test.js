// node voice-test/dates.test.js
const { findDates } = require('./dates.js');
const now = new Date(2026, 11, 27, 13, 0); // Sunday, December 27, 2026
const cases = [
  ['January 9', '2027-01-09'], ['january ninth', '2027-01-09'], ['Jan 9th', '2027-01-09'], ['best by January 20th', '2027-01-20'],
  ['January twenty first', '2027-01-21'], ['january the ninth', '2027-01-09'], ['March 15, 2027', '2027-03-15'], ['March 15 27', '2027-03-15'],
  ['march fifteenth twenty twenty seven', '2027-03-15'], ['march 15 two thousand twenty seven', '2027-03-15'], ['June 2027', '2027-06-30'],
  ['best by June twenty twenty seven', '2027-06-30'], ['February 2028', '2028-02-29'], ['June 20', '2027-06-20'], ['June 20 2027', '2027-06-20'],
  ['June 20 2028', '2028-06-20'], ['1/9', '2027-01-09'], ['1/9/27', '2027-01-09'], ['01-09-2027', '2027-01-09'], ['6/2027', '2027-06-30'],
  ['the 9th of January', '2027-01-09'], ['9 January 2028', '2028-01-09'], ['December 20', '2026-12-20'], ['December 31', '2026-12-31'],
  ['October 5', '2027-10-05'], ['January 927', '2027-01-09'], ['January 1527', '2027-01-15'], ['use by Saturday January 9', '2027-01-09'],
  ['tomorrow', '2026-12-28'], ['in 5 days', '2027-01-01'], ['two weeks', '2027-01-10'], ['Friday', '2027-01-01'], ['next week', '2027-01-03'],
  ['February 29', '2028-02-29'], ['January 9 January 20', '2027-01-09,2027-01-20'], ['January 9 no January 10', '2027-01-09,2027-01-10'],
  ['January 9th 1/20', '2027-01-09,2027-01-20'], ['january ninth march second', '2027-01-09,2027-03-02'],
  ['March', '2027-03-31'], ['May', '2027-05-31'], ['February 30', ''], ['I may march over there', ''], ['this is the milk', ''], ['one two three', ''],
  ['put 2 in the fridge', ''], ['', ''], ['13/45', ''], ['2027', ''],
  ['12 31 26', '2026-12-31'], ['twelve thirty one twenty six', '2026-12-31'], ['12:31 26', '2026-12-31'], ['12:31:26', '2026-12-31'], ['12/31/26', '2026-12-31'],
  ['12/31 26', '2026-12-31'], ['123126', '2026-12-31'], ['1231 26', '2026-12-31'], ['12 3126', '2026-12-31'], ['12-31-26', '2026-12-31'], ['12 31 2026', '2026-12-31'],
  ['12312026', '2026-12-31'], ['12 31 20 26', '2026-12-31'], ['twelve thirty first twenty six', ''], ['best by 12 31 26', '2026-12-31'],
  ['1 9 27', '2027-01-09'], ['one nine twenty seven', '2027-01-09'], ['oh one oh nine twenty seven', '2027-01-09'], ['01 09 27', '2027-01-09'], ['010927', '2027-01-09'],
  ['1927', '2027-01-09'], ['1 20 27', '2027-01-20'], ['one twenty twenty seven', '2027-01-20'], ['12027', '2027-01-20'], ['3 15 28', '2028-03-15'],
  ['12327', ''], ['12 31', ''], ['12 31 2', ''], ['13 31 26', ''], ['2 30 27', ''], ['10 12 14', ''], ['1 9 27 1 20 27', '2027-01-09,2027-01-20'], ['1 9 27 no 1 10 27', '2027-01-09,2027-01-10'],
  ['January 9 1/20/27', '2027-01-09,2027-01-20'], ['May 5', '2027-05-05'], ['October 28', '2027-10-28'], ['June 28', '2027-06-28'],
];
let bad = 0;
for (const [say, want] of cases) {
  const got = findDates(say, now, true).map(d => d.iso).join();
  if (got !== want) { bad++; console.log(`WRONG "${say}" -> ${got || 'nothing'}, wanted ${want || 'nothing'}`); }
}
console.log(`${cases.length - bad} of ${cases.length} right`);
process.exit(bad ? 1 : 0);
