import { expect, test } from 'bun:test';
import { html } from '../../src/dlc/board/safeHtml.ts';

test('escapes interpolated text so it cannot become markup', () => {
  const title = `<script>alert("x")</script> & 'more'`;

  expect(html`<h1 title="${title}">${title}</h1>`.markup).toBe(
    '<h1 title="&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;more&#39;">' +
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;more&#39;</h1>',
  );
});

test('inserts nested markup, lists, and numbers as they are', () => {
  const items = ['a<b', 'c'].map((item) => html`<li>${item}</li>`);

  expect(html`<ul data-count="${items.length}">${items}</ul>`.markup).toBe(
    '<ul data-count="2"><li>a&lt;b</li><li>c</li></ul>',
  );
});

test('inserts nothing for undefined and false', () => {
  const absent: string | undefined = undefined;

  expect(html`<p>${absent}${false}${0}</p>`.markup).toBe('<p>0</p>');
});
