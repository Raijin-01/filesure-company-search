import type { Status } from '../data/companies.ts'

// Hand labels from the supplied snapshot. Each list names the intended targets,
// not every plausible lower-ranked alternative.
function target(query: string, ids: string, kind: string, state?: string, status?: Status) {
  return { query, expected: ids.split(' '), kind, filters: { state, status } }
}

export const targets = [
  target('Devgiri Agro Private Limited', 'U68945UP1997PTC109727 U83523UP2008PTC136853', 'registered'),
  target('Devgiri Chemicals Private Limited', 'U53599GJ2003PTC105617 U52469TN2007PTC116303 U97758MH2006PTC122331 U99128UP1986PTC150553 U82121TN2018PTC174117', 'registered'),
  target('Harbourly Electricals Private Limited', 'U78609RJ2019PTC145210 U16488TG1997PTC100685 U80635KL2019PTC169733', 'registered'),
  target('Aarohan Foods Pvt Ltd', 'U86370TN2015PTC152471 U96869UP1985PTC178638 U26090DL2003PTC124112 U30439MH2002PTC168500', 'historical'),
  target('Girnar Infra (India) Limited', 'U75355DL2019PLC103562', 'registered'),
  target('  GIRNAR   Infra\t(India) LIMITED ', 'U75355DL2019PLC103562', 'registered'),
  target('Manthan Logistics Limited', 'U10105KL2018PLC137675', 'registered'),
  target('Bluepeak Infra India Limited', 'U26441RJ1988PLC100137', 'registered'),
  target('Everline Foods Pvt Ltd', 'U91543WB1991PTC100411', 'historical'),
  target('Quillon Packaging Pvt Ltd', 'U11134TN2000PTC130551 U54976MH1996PTC143292', 'historical'),
  target('Falconry Software Limited', 'U22731TN2017PLC173569', 'historical'),
  target('Girnar Infra India Ltd.', 'U75355DL2019PLC103562', 'normalized'),
  target('Girnar-Infra (India), Limited', 'U75355DL2019PLC103562', 'normalized'),
  target('Everline Foods Private Limited', 'U91543WB1991PTC100411', 'normalized'),
  target('QUILLON  Packaging PVT. LTD.', 'U54976MH1996PTC143292 U11134TN2000PTC130551', 'normalized'),
  target('Aarohan Infra (India) Private Limited', 'U81513WB1996PTC161102 U63509RJ2008PTC123427', 'registered'),
  target('Indrayani Packaging India Pvt Ltd', 'U89691DL2001PTC106302 U80723TN2002PTC165623', 'normalized'),
  target('Everline Textiles India Private Limited', 'U61171KL2018PTC156718 U60933GJ1991PTC175213', 'registered'),
  target('Girnar Inf', 'U75355DL2019PLC103562 U67470KL2012PTC111371 U18004TN2023PTC141237', 'prefix'),
  target('Orchidale Electricals Ind', 'U35223KL2024PLC106439 U21285UP1992PTC156855', 'prefix'),
  target('Sahyadriya Health', 'U17981RJ2009PTC100822 U29020RJ1998PTC111234 U77904TG2017PTC148772', 'prefix'),
  target('Foods Everline', 'U91543WB1991PTC100411', 'tokens'),
  target('india infra girnar', 'U75355DL2019PLC103562', 'tokens'),
  target('Devgiri Agro Private Limited', 'U68945UP1997PTC109727 U83523UP2008PTC136853', 'registered', 'Uttar Pradesh', 'Active'),
  target('Harbourly Electricals Private Limited', 'U16488TG1997PTC100685', 'historical', 'Telangana', 'Active'),
  target('Aarohan Foods Pvt Ltd', 'U86370TN2015PTC152471', 'historical', 'Tamil Nadu', 'Active'),
  target('Parvatiya Trading', 'U32060KA1993PTC130414', 'prefix', 'Karnataka', 'Strike Off'),
  target('Sahyadriya Healthcare', 'U29020RJ1998PTC111234', 'prefix', 'Rajasthan', 'Under Liquidation'),
  target('Manthan Logistics', 'U10105KL2018PLC137675', 'prefix', 'Kerala', 'Amalgamated'),
  target('U63241UP2023PTC100000', 'U63241UP2023PTC100000', 'number'),
  target(' u75355dl2019plc103562 ', 'U75355DL2019PLC103562', 'number'),
  target('U63241UP2023PTC100001', 'U63241UP2023PTC100000', 'suggestion'),
  target('U63241UP2023PT100000', 'U63241UP2023PTC100000', 'suggestion'),
  target('U75355DL2019PLCC103562', 'U75355DL2019PLC103562', 'suggestion'),
  target('Chandka Textiles', 'U63241UP2023PTC100000 U64234WB1998PTC181515 U48131KA2018PTC181652 U39395MH1999PTC101781 U70567UP2022PTC176720', 'fuzzy'),
  target('Gurnar Infra India', 'U75355DL2019PLC103562', 'fuzzy'),
  target('Girnar Infa India', 'U75355DL2019PLC103562', 'fuzzy'),
  target('Devgrii Agro', 'U68945UP1997PTC109727 U83523UP2008PTC136853 U53987GJ2022PTC151101', 'fuzzy'),
  target('Eevrline Foods', 'U91543WB1991PTC100411', 'fuzzy'),
  target('Sahyadriya Helathcare', 'U77904TG2017PTC148772', 'fuzzy', 'Telangana'),
  target('Manhtan Logistics', 'U10105KL2018PLC137675', 'fuzzy', 'Kerala'),
  target('Harburly Electricals', 'U16488TG1997PTC100685', 'fuzzy', 'Telangana'),
  target('Indrayni Packging', 'U89691DL2001PTC106302 U80723TN2002PTC165623', 'fuzzy'),
  target('Orchidale Electrcals India', 'U21285UP1992PTC156855', 'fuzzy', 'Uttar Pradesh'),
]

export const unrelated = [
  'zzqxv Private Limited', 'abcdefghij', 'No Such Enterprise', 'Apple Computers',
  'Random Agro', 'Chandika ZZZZZ', 'Girder Infra', 'Aarohan Spaceships',
  'Harbourly Quantum', 'Quillon Packers', 'Bluepeak Infamy', 'U00000XX2000PTC000000',
]

export const emptyResults = [
  '...', '() - !', 'x'.repeat(10000), 'Private Limited', 'pvt ltd',
  'U63241UP2023PTC100099', 'U63241UP2023PTC1000',
]
