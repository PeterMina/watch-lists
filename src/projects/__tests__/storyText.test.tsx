import { render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { storyText, type StoryPicture } from '../storyText'
import { pictureId } from './sample'

const show = (html: string) => {
  const pictures: StoryPicture[] = []
  const { container } = render(
    <>
      {storyText(html, (p) => {
        pictures.push(p)
        return <i data-testid="picture">{p.alt}</i>
      })}
    </>,
  )
  return { html: container.innerHTML, text: container.textContent, pictures, container }
}

afterEach(() => vi.restoreAllMocks())

describe('the text of a story', () => {
  it('shows what a story is made of', () => {
    const made =
      '<h3>What I did</h3><ul><li>One <b>nail</b></li><li><code>two</code></li></ul>' +
      '<blockquote><p class="who">I said</p><p dir="rtl" lang="ar">مسمار</p></blockquote>' +
      '<div class="verdict"><div class="yes"><h4>Works</h4></div><div class="no"><h4>Not yet</h4></div></div>' +
      '<table><tbody><tr><td class="n">1</td><td>plank</td></tr></tbody></table>'
    expect(show(made).html).toBe(made)
  })

  it('gives each picture and video to the page, with its place kept free', () => {
    const { pictures, html } = show(
      `<figure class="phone"><img data-picture="${pictureId(1)}" alt="The door" width="540" height="1200"><figcaption>Blue</figcaption></figure>` +
        `<video data-picture="${pictureId(2)}" aria-label="It opens" width="960" height="600"></video>` +
        `<img data-picture="${pictureId(3)}">`,
    )
    expect(pictures).toEqual([
      { id: pictureId(1), alt: 'The door', width: 540, height: 1200, video: false },
      { id: pictureId(2), alt: 'It opens', width: 960, height: 600, video: true },
      { id: pictureId(3), alt: '', width: undefined, height: undefined, video: false },
    ])
    expect(html).toContain('<figure class="phone"><i data-testid="picture">The door</i><figcaption>Blue</figcaption>')
  })

  it('runs nothing and asks no other site for anything', () => {
    const { html, pictures, container } = show(
      '<p onclick="alert(1)" style="position:fixed">Safe</p>' +
        '<script>alert(1)</script><style>body{display:none}</style><iframe src="https://example.com"></iframe>' +
        '<img src="https://example.com/x.png" onerror="alert(1)"><img data-picture="../x">' +
        '<svg><script>alert(1)</script><a href="javascript:alert(1)">s</a></svg>' +
        '<form action="https://example.com"><button>Go</button></form><object data="x"></object>' +
        '<template><p>hidden</p></template><noscript><p>no</p></noscript><!-- note -->',
    )
    expect(html).toBe('<p>Safe</p>Go')
    expect(pictures).toEqual([])
    expect(container.querySelectorAll('[onclick],[onerror],[style],[src],[href]')).toHaveLength(0)
  })

  it('opens only real web addresses, in a new tab. Any other link is just its words', () => {
    expect(show('<a href="https://example.com/a?b=1" target="x">a</a>').html).toBe(
      '<a href="https://example.com/a?b=1" target="_blank" rel="noopener noreferrer">a</a>',
    )
    for (const bad of [
      'javascript:alert(1)',
      ' JAVASCRIPT:alert(1)',
      'http://example.com',
      'file:///Users/me',
      '../x',
      '//example.com',
      'data:text/html,x',
    ])
      expect(show(`<a href="${bad}">word</a>`).html, bad).toBe('word')
  })

  it('keeps the words of a tag it does not know, and only the classes it knows', () => {
    expect(show('<section><p class="who secret">Hi <font color="red">there</font></p></section>').html).toBe(
      '<p class="who">Hi there</p>',
    )
  })

  it('has no quarrel with React about spaces in a list or a table', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    show(`
      <ul>
        <li>one</li>
      </ul>
      <table>
        <thead> <tr> <th>a</th> </tr> </thead>
        <tr> <td>b<br>c</td> </tr>
      </table>`)
    expect(error).not.toHaveBeenCalled()
  })
})
