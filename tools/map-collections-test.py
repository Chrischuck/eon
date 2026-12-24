"""Exercise the collection importer offline with synthetic specimen metadata."""
import runpy
import unittest
from pathlib import Path

import collection_places as cp

check = runpy.run_path(str(Path(__file__).with_name('map-collections.py')))['rejected']
sources = cp.publisher_info()
names, countries = cp.region_names()
identity = (42, 'Amastridae', 'Mollusca', 'Stylommatophora')
latin = 'Amastra biplicata'
record = dict(basisOfRecord='PreservedSpecimen', catalogNumber='123',
              occurrenceID='aabbccdd-1234-5678-abcd-3456789abcde', taxonRank='species',
              scientificName=latin+' (Newcomb, 1854)', phylum='Mollusca', family='Amastridae',
              country='United States', countryCode='US', stateProvince='Hawaii',
              year='1902', eventDate='1902-09-10', occurrenceStatus='present')


def collect(key='dmnh', **patch):
    data = {**record, **patch}
    return cp.specimen(key, identity, latin, lambda k: data.get(k, ''))


class TestCollection(unittest.TestCase):
    def test_geo(self):
        item = collect()
        self.assertEqual(item[7:], [1902, 'United States', 'US', names['Hawaii'], 'stateProvince=Hawaii'])
        self.assertEqual(collect(stateProvince='Alaska')[10], 19)
        self.assertIsNone(collect(country='Mexico'))
        self.assertIsNone(collect(country='', countryCode='', institutionCode='US'))
        self.assertIsNone(collect(stateProvince='', locality='Washington'))
        self.assertIsNone(collect(stateProvince='', locality='eastern Hawaii?'))
        self.assertEqual(collect(country='Portugal', countryCode='PT', stateProvince='Madeira')[10],
                         names['Madeira'])
        self.assertEqual(collect(country='Spain', countryCode='ES', stateProvince='Canarias')[10],
                         names['Canary Is.'])
        self.assertEqual(collect(country='Ecuador', countryCode='EC', stateProvince='Provincia de Galapagos')[10],
                         names['Galápagos'])
        with self.assertRaises(AssertionError):
            cp.checked_area(countries['ES'], 'stateProvince=Hawaii')
        self.assertEqual(cp.region('nhmd', 'India CIP', ''), countries['IN'])
        self.assertIsNone(cp.region('aarhus', 'India CIP', ''))
        self.assertIsNone(cp.region('dmnh', 'Georgia', ''))
        self.assertEqual(cp.region('kznm', 'RÃ©union', ''), names['Réunion'])

    def test_dates(self):
        self.assertEqual(collect(year='', eventDate='1901-09/1901-12')[7], 1901)
        for event in ('1901/1902', '1901-12-30/1902-01-01', '1900-01-01'):
            self.assertEqual(collect(eventDate=event)[7], 0)
        self.assertEqual(collect(year='', eventDate='')[7], 0)
        self.assertEqual(collect(year='1600', eventDate='')[7], 0)

    def test_specimen(self):
        for key, value in (
            ('kingdom', 'Plantae'), ('phylum', 'Annelida'), ('family', 'Achatinellidae'),
            ('basisOfRecord', 'FossilSpecimen'), ('occurrenceStatus', 'absent'),
            ('occurrenceRemarks', 'subfossil material'), ('preparations', 'fossil shell'),
            ('habitat', 'aquarium'), ('establishmentMeans', 'captive'),
            ('scientificName', latin + ' cf.'), ('scientificName', 'Amastra magna'),
            ('identificationQualifier', '?'), ('identificationRemarks', 'uncertain'),
            ('informationWithheld', 'location'), ('infraspecificEpithet', 'minor'),
            ('taxonRank', 'subspecies'), ('license', 'CC BY-NC 4.0'),
            ('occurrenceID', ''), ('catalogNumber', 'unknown'), ('catalogNumber', '<img>')):
            with self.subTest(field=key):
                self.assertIsNone(collect(**{key: value}))
        self.assertTrue(collect(scientificName='Amastra (Amastra) biplicata'))
        url = 'https://data.biodiversitydata.nl/naturalis/specimen/'
        self.assertTrue(collect('naturalis', occurrenceID=url+'123'))
        self.assertIsNone(collect('naturalis', occurrenceID=url+'124'))

    def test_order_archive(self):
        # The Naturalis insect files sometimes omit phylum. Dataset,
        # specimen and the local order must still agree unambiguously.
        def insect(order='Hymenoptera', **patch):
            data = dict(record, kingdom='Animalia', phylum='', family='Braconidae',
                        scientificName='Aclitus obscuripennis', order='Hymenoptera',
                        country='Netherlands', countryCode='NL', stateProvince='',
                        occurrenceID='https://data.biodiversitydata.nl/naturalis/specimen/123')
            data.update(patch)
            return cp.specimen('naturalis-hymenoptera', (104012, 'Braconidae', 'Arthropoda', order),
                               'Aclitus obscuripennis', lambda key: data.get(key, ''))
        self.assertTrue(insect())
        self.assertIsNone(insect('Diptera'))
        self.assertIsNone(insect(phylum='Mollusca'))
        self.assertIsNone(insect(**{'class': 'Arachnida'}))
        self.assertIsNone(insect(kingdom=''))
        self.assertIsNone(insect(occurrenceID='https://example.com/123'))

    def test_public_link(self):
        info = sources['dmnh']
        item = collect()
        match = dict(key=10239, datasetKey=info['dataset'], occurrenceID=item[6], catalogNumber='123',
                     species=latin, genus='Amastra', family=identity[1], phylum=identity[2],
                     basisOfRecord='PRESERVED_SPECIMEN', occurrenceStatus='DETECTED',
                     countryCode='US', year=1902, issues=[],
                     license='https://creativecommons.org/publicdomain/zero/1.0/')
        self.assertIsNone(check(item, [match], info))
        self.assertIsNone(check(item, [dict(match, countryCode=None, year=None)], info))
        proof = [42, latin, 'AB12', '(Newcomb, 1854)', 'Amastridae',
                 'Alternateidae', 'Mollusca', 5, 'Gastropoda', 1130]
        listed = dict(match, family=proof[5])
        self.assertIsNone(check(item, [listed], info, proof))
        self.assertEqual(check(item, [listed], info), 'classification')
        for index, value in ((0, 12), (1, 'Amastra magna'), (4, 'Otheridae'),
                             (5, 'Otheridae'), (6, 'Arthropoda')):
            other = proof.copy()
            other[index] = value
            self.assertEqual(check(item, [listed], info, other), 'classification')
        for key, value in (('countryCode', 'IN'), ('year', 1903), ('issues', ['TAXON_MATCH_FUZZY']),
                           ('phylum', 'Arthropoda'), ('family', None), ('key', 3416270069)):
            self.assertTrue(check(item, [{**listed, key: value}], info, proof))
        for results in ([], [match, match]):
            self.assertTrue(check(item, results, info))
        for k, value in (
            ('key', -1), ('datasetKey', 'other'), ('occurrenceID', 'another'),
            ('catalogNumber', '124'), ('basisOfRecord', 'HUMAN_OBSERVATION'),
            ('species', 'Amastra magna'), ('genus', None), ('family', 'Camaenidae'),
            ('phylum', None), ('issues', ['TAXON_MATCH_FUZZY']),
            ('issues', ['COUNTRY_COORDINATE_MISMATCH']), ('countryCode', 'AU'),
            ('year', 1911), ('license', 'CC BY-NC 4.0')):
            with self.subTest(field=k):
                self.assertTrue(check(item, [{**match, k: value}], info))


if __name__ == '__main__':
    unittest.main()
