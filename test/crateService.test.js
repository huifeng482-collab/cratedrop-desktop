const test = require('node:test');
const assert = require('node:assert/strict');
const service = require('../src/main/crateService');

test('parseWeeklyCrateHtml extracts weekly records and video IDs', () => {
  const html = `
    <h2>Week of 14 December 2026</h2>
    <li class="card"><span class="mono">01</span><img src="https://i.ytimg.com/vi/FzoGhxypme8/mqdefault.jpg" /><div><a href="/track/26c804e0-6577-46d9-af09-acf266399bbe">Harold Land<!-- --> · <!-- -->Damisi</a><p>1991 · UK · Post Bop</p></div></li>
    <li class="card"><span class="mono">02</span><img src="https://i.ytimg.com/vi/dfYLHZPeyKY/mqdefault.jpg" /><div><a href="/track/ba2850cb-3866-4ce0-a5b5-40124c4652c5">Bobby Bland<!-- --> · <!-- -->Ain&#x27;t Nothing You Can Do</a><p>US · Soul</p></div></li>
  `;
  const parsed = service.parseWeeklyCrateHtml(html);
  assert.equal(parsed.weekLabel, 'Week of 14 December 2026');
  assert.equal(parsed.items.length, 2);
  assert.equal(parsed.items[0].artist, 'Harold Land');
  assert.equal(parsed.items[0].title, 'Damisi');
  assert.equal(parsed.items[0].youtubeVideoId, 'FzoGhxypme8');
  assert.equal(parsed.items[1].title, "Ain't Nothing You Can Do");
});

test('parseOnThisDayHtml parses schema.org ItemList sorted by year descending', () => {
  const html = `
    <script type="application/ld+json">
    {"@context":"https://schema.org","@type":"ItemList","name":"Records released on 18 December","itemListElement":[
      {"@type":"ListItem","position":1,"item":{"@type":"MusicAlbum","name":"Chatter-Box","byArtist":{"@type":"MusicGroup","name":"Duke Ellington"},"datePublished":"1937-12-18","url":"https://www.discogs.com/release/30832572"}},
      {"@type":"ListItem","position":2,"item":{"@type":"MusicAlbum","name":"Some Came Running","byArtist":{"@type":"MusicGroup","name":"Elmer Bernstein"},"datePublished":"1958-12-18","url":"https://www.discogs.com/release/12444853"}}
    ]}
    </script>
  `;
  const parsed = service.parseOnThisDayHtml(html);
  assert.equal(parsed.heading, 'Records released on 18 December');
  assert.equal(parsed.items.length, 2);
  assert.equal(parsed.items[0].year, 1958);
  assert.equal(parsed.items[0].discogsReleaseId, 12444853);
  assert.equal(parsed.items[1].year, 1937);
});

test('parseStylesMapHtml, parseTrackPageYoutubeId and parseCurrentJourneyWeek work', () => {
  const styles = service.parseStylesMapHtml('<a href="/discover/style/modal">Modal</a><a href="/discover/style/dub">Dub</a>');
  assert.deepEqual(styles, ['Modal', 'Dub']);
  assert.equal(service.parseTrackPageYoutubeId('{"youtubeVideoId":"E21oGwjg1sE"}'), 'E21oGwjg1sE');
  assert.equal(service.parseCurrentJourneyWeek('This week: 1970s Turkey Stop 7 of 52'), 7);
});

test('LRC parser parses synced timestamps and finds active line', async () => {
  const { parseLrc, findActiveLyricIndex } = await import('../src/renderer/lyrics.js');
  const lines = parseLrc('[00:05.50]The falling leaves\n[00:12.00]Drift by the window\n[00:18.25]The autumn leaves of red and gold');
  assert.equal(lines.length, 3);
  assert.equal(lines[0].text, 'The falling leaves');
  assert.equal(findActiveLyricIndex(lines, 2.0), -1);
  assert.equal(findActiveLyricIndex(lines, 6.0), 0);
  assert.equal(findActiveLyricIndex(lines, 13.5), 1);
  assert.equal(findActiveLyricIndex(lines, 22.0), 2);
});
