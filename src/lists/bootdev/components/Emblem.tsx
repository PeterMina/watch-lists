import type { ReactNode } from 'react'

const pen = { fill: 'none', strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** One emblem for each stop on the path and each course beside it, so no two cards look the same. All drawn for this page:
    none of them is the logo of a language or a tool. */
const EMBLEMS: Record<string, ReactNode> = {
  // a snake
  'learn-python-beginners': (
    <>
      <path d="M12 39h19c10 0 10-14 0-14H19C8 25 9 10 20 10h9" {...pen} strokeWidth="9" stroke="#5b8fd6" />
      <path d="M14 39h15M20 25h10" {...pen} strokeWidth="3" strokeDasharray="1 7" stroke="#ffd35c" />
      <rect x="26" y="3" width="18" height="14" rx="7" fill="#ffd35c" />
      <circle cx="36" cy="8.5" r="2" fill="#1c1e29" />
    </>
  ),
  // a terminal
  'learn-linux': (
    <>
      <rect x="3" y="7" width="42" height="34" rx="4" fill="#0d0f16" stroke="#a3b3c7" strokeWidth="2.5" />
      <path d="m11 17 7 6-7 6" {...pen} stroke="#7fdca4" />
      <path d="M23 30h11" {...pen} stroke="#e8ecf1" />
    </>
  ),
  // a book that looks back
  'build-bookbot-python': (
    <>
      <path d="M24 13C17 8 9 8 3 10v29c6-2 14-2 21 3 7-5 15-5 21-3V10c-6-2-14-2-21 3z" fill="#b5502f" />
      <path d="M24 16C18 12 12 12 7 13v22c5-1 11-1 17 3 6-4 12-4 17-3V13c-5-1-11-1-17 3z" fill="#f0dfbd" />
      <path d="M24 16v22" stroke="#b5502f" strokeWidth="2" />
      <circle cx="16" cy="23" r="4" fill="#1c1e29" />
      <circle cx="32" cy="23" r="4" fill="#1c1e29" />
      <path d="M14 31h4M30 31h4" {...pen} strokeWidth="2.5" stroke="#b5502f" />
    </>
  ),
  // a branch
  'learn-git': (
    <>
      <path d="M13 8v32M13 30c0-11 22-6 22-17" {...pen} strokeWidth="5" stroke="#8a5a28" />
      <circle cx="13" cy="8" r="5.5" fill="#e9743f" />
      <circle cx="13" cy="40" r="5.5" fill="#e9743f" />
      <circle cx="35" cy="12" r="5.5" fill="#7fdca4" />
    </>
  ),
  // boxes made from boxes
  'learn-object-oriented-programming-python': (
    <>
      <path d="m24 3 18 10v21L24 45 6 34V13z" fill="#3f6fb8" />
      <path d="m24 3 18 10-18 10L6 13z" fill="#9cc0f2" />
      <path d="M24 23v22L6 34V13z" fill="#5b8fd6" />
      <path d="m24 14 9 5-9 5-9-5z" fill="#ffd35c" />
    </>
  ),
  // a ship and a rock
  'build-asteroids-python': (
    <>
      <path d="m30 6 9 2 6 8-3 9-9 4-8-5-1-10z" fill="#7d8798" />
      <circle cx="35" cy="16" r="3" fill="#4e5564" />
      <path d="m6 43 6-22 9 13z" fill="#e8ecf1" />
      <path d="m18 22 5-6M25 30l3-3" {...pen} strokeWidth="3" stroke="#efbd43" />
    </>
  ),
  // lambda
  'learn-functional-programming-python': (
    <>
      <circle cx="24" cy="24" r="21" fill="#3a2a63" stroke="#a88be8" strokeWidth="2.5" />
      <path d="M16 12c7-1 8 4 10 9l6 15M23 22l-8 14" {...pen} strokeWidth="5" stroke="#e3d6ff" />
    </>
  ),
  // a small robot
  'build-ai-agent-python': (
    <>
      <path d="M24 11V4" {...pen} stroke="#a3b3c7" />
      <circle cx="24" cy="5" r="3.5" fill="#efbd43" />
      <rect x="6" y="12" width="36" height="27" rx="8" fill="#5a6b8c" />
      <rect x="11" y="18" width="26" height="12" rx="6" fill="#10131c" />
      <circle cx="18" cy="24" r="3" fill="#6fe3dc" />
      <circle cx="30" cy="24" r="3" fill="#6fe3dc" />
      <path d="M17 44h14" {...pen} stroke="#a3b3c7" />
    </>
  ),
  // a tree of nodes
  'learn-data-structures-and-algorithms-python': (
    <>
      <path d="M24 9 12 25M24 9l12 16M12 25 6 40M12 25l7 15M36 25v15" {...pen} strokeWidth="3" stroke="#a3b3c7" />
      <circle cx="24" cy="8" r="6" fill="#efbd43" />
      <circle cx="12" cy="25" r="5" fill="#5b8fd6" />
      <circle cx="36" cy="25" r="5" fill="#5b8fd6" />
      <g fill="#7fdca4">
        <circle cx="6" cy="40" r="4" />
        <circle cx="19" cy="40" r="4" />
        <circle cx="36" cy="40" r="4" />
      </g>
    </>
  ),
  // a page of code
  'build-static-site-generator-python': (
    <>
      <path d="M8 3h22l10 10v32H8z" fill="#e8ecf1" />
      <path d="M30 3v10h10z" fill="#a3b3c7" />
      <path d="m19 21-6 6 6 6M29 21l6 6-6 6" {...pen} stroke="#b5502f" />
    </>
  ),
  // a hammer
  'build-personal-project-1': (
    <>
      <path d="m10 42 19-21" {...pen} strokeWidth="7" stroke="#8a5a28" />
      <path d="m19 11 8-7 16 15-7 8-5-2-7-7z" fill="#a9b9cc" />
      <path d="m19 11 8-7 4 4-8 8z" fill="#d7dee6" />
    </>
  ),
  // fast, straight ahead
  'learn-golang': (
    <>
      <path d="m20 8 22 16-22 16 5-16z" fill="#4fc3d9" />
      <path d="m20 8 22 16H25z" fill="#a5e8f3" />
      <path d="M4 16h9M2 24h12M4 32h9" {...pen} strokeWidth="3.5" stroke="#4fc3d9" />
    </>
  ),
  // the world, and a letter to it
  'learn-http-clients-golang': (
    <>
      <circle cx="21" cy="25" r="18" fill="#22507a" />
      <path d="M3 25h36M21 7c-13 12-13 24 0 36M21 7c13 12 13 24 0 36" {...pen} strokeWidth="2.5" stroke="#8fc7ee" />
      <path d="m30 14 14-9-5 15-3-4z" fill="#efbd43" />
    </>
  ),
  // paw prints in a notebook
  'build-pokedex-cli-golang': (
    <>
      <rect x="8" y="4" width="33" height="40" rx="4" fill="#2f7d5b" />
      <path d="M14 4v40" stroke="#1c5039" strokeWidth="3" />
      <ellipse cx="28" cy="29" rx="7" ry="6" fill="#f0dfbd" />
      <g fill="#f0dfbd">
        <circle cx="20" cy="20" r="3" />
        <circle cx="26" cy="16" r="3" />
        <circle cx="33" cy="17" r="3" />
        <circle cx="37" cy="23" r="2.5" />
      </g>
    </>
  ),
  // a barrel of data
  'learn-sql': (
    <>
      <path d="M7 11v26c0 9 34 9 34 0V11z" fill="#2b8794" />
      <path d="M7 20c0 9 34 9 34 0M7 30c0 9 34 9 34 0" fill="none" stroke="#14505c" strokeWidth="3" />
      <ellipse cx="24" cy="11" rx="17" ry="7" fill="#8fe0dc" />
    </>
  ),
  // news from everywhere
  'build-blog-aggregator-golang': (
    <>
      <rect x="4" y="9" width="34" height="32" rx="3" fill="#f0dfbd" />
      <path d="M38 17h6v19c0 3-2 5-4 5h-6z" fill="#c9b48a" />
      <path d="M10 16h22" {...pen} stroke="#1c1e29" />
      <rect x="9" y="23" width="11" height="12" fill="#b5502f" />
      <path d="M25 25h7M25 30h7M25 35h7" {...pen} strokeWidth="2.5" stroke="#7a6a48" />
    </>
  ),
  // servers in a rack
  'learn-http-servers-golang': (
    <>
      <g fill="#46536f">
        <rect x="5" y="4" width="38" height="11" rx="3" />
        <rect x="5" y="18" width="38" height="11" rx="3" />
        <rect x="5" y="32" width="38" height="11" rx="3" />
      </g>
      <g fill="#7fdca4">
        <circle cx="13" cy="9.5" r="2.5" />
        <circle cx="13" cy="23.5" r="2.5" />
      </g>
      <circle cx="13" cy="37.5" r="2.5" fill="#efbd43" />
      <path d="M23 9.5h14M23 23.5h14M23 37.5h14" {...pen} strokeWidth="2.5" stroke="#a3b3c7" />
    </>
  ),
  // files in the sky
  'learn-file-servers-s3-cloudfront-golang': (
    <>
      <path d="M13 36c-13 0-13-16-1-17C13 5 33 4 35 17c12 0 12 19 0 19z" fill="#9cc0f2" />
      <path d="M18 20h9l5 5v19H18z" fill="#e8ecf1" />
      <path d="M27 20v5h5z" fill="#a3b3c7" />
      <path d="M22 31h6M22 36h6" {...pen} strokeWidth="2.5" stroke="#5466a0" />
    </>
  ),
  // boxes on a boat
  'learn-docker': (
    <>
      <path d="M10 16h9v9h-9zM21 16h9v9h-9zM21 5h9v9h-9z" fill="#e9743f" />
      <path d="M32 16h9v9h-9z" fill="#efbd43" />
      <path d="M3 28h42c-2 9-9 14-20 14S6 38 3 28z" fill="#3f6fb8" />
      <path d="M4 44c5-4 8 2 13-1s8 2 13-1 8 2 14-1" {...pen} strokeWidth="2.5" stroke="#8fc7ee" />
    </>
  ),
  // a shield
  'learn-web-security-golang': (
    <>
      <path d="M24 3c6 4 12 6 18 6 1 18-5 29-18 36C11 38 5 27 6 9c6 0 12-2 18-6z" fill="#8a5a28" />
      <path d="M24 8c4 3 9 5 14 5 0 14-4 22-14 27z" fill="#e5ae3c" />
      <path d="M24 8c-4 3-9 5-14 5 0 14 4 22 14 27z" fill="#ffd98a" />
      <path d="M24 17a4.5 4.5 0 0 0-2.5 8.2L20 32h8l-1.5-6.8A4.5 4.5 0 0 0 24 17z" fill="#3a2508" />
    </>
  ),
  // one voice, many ears
  'learn-pub-sub-rabbitmq-golang': (
    <>
      <path d="M5 19h9L30 7v32L14 28H5z" fill="#e9743f" />
      <path d="M12 28h7l3 14h-7z" fill="#8a3d1f" />
      <path d="M36 16c5 4 5 10 0 14M40 9c9 8 9 20 0 28" {...pen} strokeWidth="3.5" stroke="#efbd43" />
    </>
  ),
  // a spark
  'learn-ai-coding': (
    <>
      <path d="M20 5c2 12 5 15 17 18-12 3-15 6-17 18C18 29 15 26 3 23 15 20 18 17 20 5z" fill="#a88be8" />
      <path d="M38 3c1 5 2 6 7 7-5 1-6 2-7 7-1-5-2-6-7-7 5-1 6-2 7-7z" fill="#6fe3dc" />
      <path d="M38 32c1 4 2 5 6 6-4 1-5 2-6 6-1-4-2-5-6-6 4-1 5-2 6-6z" fill="#efbd43" />
    </>
  ),
  // a cup
  'build-capstone-project': (
    <>
      <path d="M12 9H4c0 11 5 15 11 15M36 9h8c0 11-5 15-11 15" {...pen} strokeWidth="3.5" stroke="#c18500" />
      <path d="M11 4h26c0 17-4 26-13 26S11 21 11 4z" fill="#efbd43" />
      <path d="M24 4h13c0 17-4 26-13 26z" fill="#c18500" />
      <path d="M21 30h6v7h7v7H14v-7h7z" fill="#8a5a28" />
    </>
  ),
  // a suitcase
  'learn-job-search': (
    <>
      <path d="M17 13V6h14v7" {...pen} stroke="#8a5a28" />
      <rect x="3" y="13" width="42" height="29" rx="4" fill="#a86a33" />
      <path d="M3 25c14 7 28 7 42 0" fill="none" stroke="#5b3714" strokeWidth="3" />
      <rect x="20" y="24" width="8" height="8" rx="2" fill="#efbd43" />
    </>
  ),
  // ---- the courses beside the path ----
  // an anvil: closer to the metal
  'learn-c': (
    <>
      <path d="M14 10h29v6c-8 1-13 5-13 10v3H18v-3c0-4-3-7-9-7-4 0-6-4-6-7h11z" fill="#a9b9cc" />
      <path d="M14 10h29v4H14z" fill="#e8ecf1" />
      <path d="M12 41c0-6 6-6 6-12h12c0 6 7 6 7 12z" fill="#6c7a90" />
      <path d="m33 4 3 3M40 3l-1 4M28 3v3" {...pen} strokeWidth="2.5" stroke="#efbd43" />
    </>
  ),
  // blocks of memory, some of them free
  'learn-memory-management-c': (
    <>
      <g fill="#5b8fd6">
        <rect x="4" y="5" width="12" height="11" rx="2" />
        <rect x="18" y="5" width="12" height="11" rx="2" />
        <rect x="4" y="18" width="12" height="11" rx="2" />
        <rect x="32" y="31" width="12" height="11" rx="2" />
      </g>
      <g fill="#7fdca4">
        <rect x="32" y="18" width="12" height="11" rx="2" />
        <rect x="4" y="31" width="12" height="11" rx="2" />
      </g>
      <g fill="none" stroke="#606877" strokeWidth="2" strokeDasharray="3 3">
        <rect x="33" y="6" width="10" height="9" rx="1" />
        <rect x="19" y="19" width="10" height="9" rx="1" />
        <rect x="19" y="32" width="10" height="9" rx="1" />
      </g>
    </>
  ),
  // the shortest way through
  'learn-data-structures-and-algorithms-python-2': (
    <>
      <path d="M8 38 14 12l20-3 8 19-18 13zM14 12l10 29M34 9l-10 32" {...pen} strokeWidth="2.5" stroke="#606877" />
      <path d="m8 38 6-26 20-3 8 19" {...pen} strokeWidth="4" stroke="#efbd43" />
      <circle cx="8" cy="38" r="5" fill="#7fdca4" />
      <circle cx="42" cy="28" r="5" fill="#e9743f" />
      <g fill="#a3b3c7">
        <circle cx="14" cy="12" r="4" />
        <circle cx="34" cy="9" r="4" />
        <circle cx="24" cy="41" r="4" />
      </g>
    </>
  ),
  // branches that leave and come back
  'learn-git-2': (
    <>
      <path d="M24 5v38M24 13c-14 3-14 19 0 22M24 9c17 4 17 23 0 30" {...pen} strokeWidth="4.5" stroke="#8a5a28" />
      <g fill="#e9743f">
        <circle cx="24" cy="6" r="5" />
        <circle cx="24" cy="42" r="5" />
      </g>
      <circle cx="13.5" cy="24" r="5" fill="#7fdca4" />
      <circle cx="37" cy="24" r="5" fill="#a88be8" />
    </>
  ),
  // a padlock
  'learn-cryptography-golang': (
    <>
      <path d="M14 22v-7c0-13 20-13 20 0v7" {...pen} strokeWidth="5" stroke="#a9b9cc" />
      <rect x="7" y="21" width="34" height="24" rx="5" fill="#e5ae3c" />
      <path d="M7 34h34v6a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5z" fill="#c18500" />
      <circle cx="24" cy="31" r="4" fill="#3a2508" />
      <path d="M24 32v6" {...pen} strokeWidth="3.5" stroke="#3a2508" />
    </>
  ),
  // a question goes, an answer comes back
  'learn-http-protocol-golang': (
    <>
      <path d="M4 15h31M27 6l10 9-10 9" {...pen} strokeWidth="5" stroke="#4fc3d9" />
      <path d="M44 34H13M21 25l-10 9 10 9" {...pen} strokeWidth="5" stroke="#efbd43" />
    </>
  ),
  // a lantern in the dark
  'learn-logging-observability-golang': (
    <>
      <path d="M16 12c0-11 16-11 16 0" {...pen} strokeWidth="3" stroke="#a3b3c7" />
      <path d="M13 12h22l3 6H10z" fill="#8a5a28" />
      <path d="M12 18h24v20H12z" fill="#ffd98a" />
      <path d="M24 21c5 5 5 8 4 11-1 4-7 4-8 0-1-3 1-6 4-11z" fill="#e9743f" />
      <path d="M12 18v20M36 18v20" stroke="#5b3714" strokeWidth="3" />
      <path d="M9 38h30v6H9z" fill="#8a5a28" />
    </>
  ),
  // round and round, checked every time
  'learn-ci-cd-github-docker-golang': (
    <>
      <path d="M41 21A18 18 0 0 0 9 14M7 27a18 18 0 0 0 32 7" {...pen} strokeWidth="5" stroke="#5b8fd6" />
      <path d="M8 4v11h11M40 44V33H29" {...pen} strokeWidth="5" stroke="#5b8fd6" />
      <path d="m16 25 6 6 11-13" {...pen} strokeWidth="5" stroke="#7fdca4" />
    </>
  ),
  // a balloon over the clouds
  'learn-aws': (
    <>
      <path d="M24 2c21 0 19 21 5 31H19C5 23 3 2 24 2z" fill="#e9743f" />
      <path d="M24 2c9 0 9 21 3 31h-6c-6-10-6-31 3-31z" fill="#f0dfbd" />
      <path d="m20 33 1 4M28 33l-1 4" stroke="#a3b3c7" strokeWidth="2" />
      <rect x="19" y="37" width="10" height="8" rx="2" fill="#8a5a28" />
      <path
        d="M5 43c-5 0-5-7 1-7 1-5 8-4 8 0 4 0 4 7 0 7zM36 45c-5 0-4-6 0-6 1-4 7-3 7 1 4 0 3 5 0 5z"
        fill="#9cc0f2"
      />
    </>
  ),
  // a hive: many small rooms, all looked after
  'learn-kubernetes': (
    <>
      <path d="m24 2 9 5v10l-9 5-9-5V7z" fill="#efbd43" />
      <path d="m13 21 9 5v10l-9 5-9-5V26z" fill="#c18500" />
      <path d="m35 21 9 5v10l-9 5-9-5V26z" fill="#e5ae3c" />
      <g fill="#3a2508">
        <path d="m24 8 4 2v5l-4 2-4-2v-5zM35 27l4 2v5l-4 2-4-2v-5z" />
      </g>
      <path d="m13 27 4 2v5l-4 2-4-2v-5z" fill="#ffe7b0" />
    </>
  ),
  // a bolt
  'learn-javascript': (
    <>
      <circle cx="24" cy="24" r="21" fill="#2b2416" stroke="#c18500" strokeWidth="2.5" />
      <path d="M28 5 12 27h10l-3 16 17-23H25z" fill="#ffd35c" />
    </>
  ),
  // a ruler and a pencil: everything measured first
  'learn-typescript': (
    <>
      <path d="M4 34 34 4l10 10-30 30z" fill="#5b8fd6" />
      <path d="m10 28 4 4M16 22l6 6M22 16l4 4M28 10l6 6" {...pen} strokeWidth="2.5" stroke="#e8ecf1" />
      <path d="m5 5 5 1 13 13-4 4L6 10z" fill="#efbd43" />
      <path d="m29 33 4-4 9 9 2 6-6-2z" fill="#efbd43" />
      <path d="m42 38 2 6-6-2z" fill="#1c1e29" />
    </>
  ),
  // looks it up before it answers
  'learn-retrieval-augmented-generation': (
    <>
      <rect x="5" y="8" width="22" height="34" rx="2" fill="#a3b3c7" />
      <rect x="10" y="4" width="22" height="34" rx="2" fill="#e8ecf1" />
      <path d="M15 12h12M15 18h12M15 24h7" {...pen} strokeWidth="2.5" stroke="#7a86a0" />
      <circle cx="32" cy="30" r="9" fill="#2a1f4acc" stroke="#a88be8" strokeWidth="4" />
      <path d="m39 37 6 7" {...pen} strokeWidth="5" stroke="#a88be8" />
      <path d="M32 25c.6 3 1.6 4 5 5-3.4 1-4.4 2-5 5-.6-3-1.6-4-5-5 3.4-1 4.4-2 5-5z" fill="#6fe3dc" />
    </>
  ),
  // a bear that counts
  'learn-pandas': (
    <>
      <circle cx="10" cy="12" r="7" fill="#1c1e29" stroke="#606877" strokeWidth="1.5" />
      <circle cx="38" cy="12" r="7" fill="#1c1e29" stroke="#606877" strokeWidth="1.5" />
      <ellipse cx="24" cy="26" rx="19" ry="18" fill="#e8ecf1" />
      <ellipse cx="16" cy="25" rx="5" ry="6.5" transform="rotate(24 16 25)" fill="#1c1e29" />
      <ellipse cx="32" cy="25" rx="5" ry="6.5" transform="rotate(-24 32 25)" fill="#1c1e29" />
      <circle cx="17" cy="24" r="1.8" fill="#fff" />
      <circle cx="31" cy="24" r="1.8" fill="#fff" />
      <path d="M21 33h6l-3 3zM24 36v2" {...pen} strokeWidth="2" stroke="#1c1e29" fill="#1c1e29" />
    </>
  ),
  // a pie, one piece pulled out
  'learn-power-bi': (
    <>
      <path d="M22 26V6a20 20 0 1 0 20 20z" fill="#2b8794" />
      <path d="M22 26 8 40a20 20 0 0 0 34-14z" fill="#8fe0dc" />
      <path d="M27 21V2a19 19 0 0 1 19 19z" fill="#e9743f" />
    </>
  ),
  // a maze
  'build-maze-solver-python': (
    <>
      <path
        d="M5 14V5h38v38H5V22M14 14h20v20H14V22M24 14v11"
        {...pen}
        strokeLinecap="square"
        strokeLinejoin="miter"
        stroke="#7d8798"
      />
      <path d="M2 18h7.5v20.5h29V9.5" {...pen} strokeWidth="2.5" strokeDasharray="1 5" stroke="#7fdca4" />
    </>
  ),
  // a web
  'build-web-scraper-python': (
    <>
      <path d="M24 3v42M3 24h42M9 9l30 30M39 9 9 39" stroke="#606877" strokeWidth="2" />
      <path
        d="M24 14 31 17l3 7-3 7-7 3-7-3-3-7 3-7zM24 5l13 6 6 13-6 13-13 6-13-6-6-13 6-13z"
        {...pen}
        strokeWidth="2.5"
        stroke="#d7dee6"
      />
      <circle cx="31" cy="31" r="4.5" fill="#e9743f" />
    </>
  ),
  // the one who made it
  'build-web-scraper-golang': (
    <>
      <path d="M24 2v18" stroke="#a3b3c7" strokeWidth="2" />
      <path
        d="M17 24 7 18 4 25M16 29H6l-3 7M18 34l-8 4v7M31 24l10-6 3 7M32 29h10l3 7M30 34l8 4v7"
        {...pen}
        strokeWidth="3"
        stroke="#4fc3d9"
      />
      <circle cx="24" cy="31" r="9" fill="#22507a" stroke="#4fc3d9" strokeWidth="2.5" />
      <circle cx="24" cy="21" r="5.5" fill="#4fc3d9" />
      <circle cx="22" cy="21" r="1.5" fill="#10131c" />
      <circle cx="26" cy="21" r="1.5" fill="#10131c" />
    </>
  ),
  // a letter with a seal
  'learn-http-clients-python': (
    <>
      <rect x="3" y="9" width="42" height="30" rx="3" fill="#f0dfbd" />
      <path d="m4 11 20 17 20-17" {...pen} strokeWidth="3" stroke="#c9b48a" />
      <path d="m4 38 14-14M44 38 30 24" {...pen} strokeWidth="2.5" stroke="#c9b48a" />
      <circle cx="24" cy="27" r="6.5" fill="#b5302f" />
      <circle cx="24" cy="27" r="3" fill="#e0645a" />
    </>
  ),
  // a wrench
  'build-personal-project-2': (
    <>
      <path d="M12 38 30 19" {...pen} strokeWidth="8" stroke="#a9b9cc" />
      <path d="M41 11l-7 6-5-1-1-5 6-7c-9-3-17 6-13 14s14 8 18 2c2-3 3-6 2-9z" fill="#a9b9cc" />
      <circle cx="12" cy="38" r="2.5" fill="#4e5564" />
    </>
  ),
}

export const Emblem = ({ id }: { id: string }) => (
  <svg className="emblem" viewBox="0 0 48 48" aria-hidden="true">
    {EMBLEMS[id] ?? (
      // a TypeScript course is the Go one again in other words: the same emblem, with braces in the corner
      <>
        {EMBLEMS[id.replace(/-typescript$/, '-golang')]}
        <circle cx="38" cy="38" r="10" fill="#1c1e29" />
        <path
          d="M36 32c-3 0-1 5-4 6 3 1 1 6 4 6M40 32c3 0 1 5 4 6-3 1-1 6-4 6"
          {...pen}
          strokeWidth="2.5"
          stroke="#9cc0f2"
        />
      </>
    )}
  </svg>
)
