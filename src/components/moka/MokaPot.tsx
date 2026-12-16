import { useId } from 'react'
import type { QualityLevel } from '../../core/types'

type MokaPotProps = {
  heat: number
  temp: number
  fill: number
  flow: number
  sputtering: boolean
  upperOnly?: boolean
  cutaway: boolean
  quality?: QualityLevel
}

const clamp = (x: number) => Math.min(1, Math.max(0, x))

export function MokaPot({ heat, temp, fill, flow, sputtering, cutaway, upperOnly = false, quality = 'high' }: MokaPotProps) {
  const prefix = useId().replace(/:/g, '')
  const id = (key: string) => `${prefix}-${key}`
  const paint = (key: string) => `url(#${id(key)})`
  const metal = paint('metal')
  const hot = clamp(heat / 100)
  const plume = sputtering && !cutaway && !upperOnly
  const steamDuration = plume ? '0.65s' : '2.4s'
  const steam = clamp((temp - 68) / 30)
  const level = 182 - 76 * clamp(fill)
  const water = 228 + 41 * clamp(fill)
  const pouring = flow > 0.001
  const jet = clamp(flow / 4)
  const gradient = (key: string, colors: string[], vertical = false) => (
    <linearGradient id={id(key)} x2={vertical ? '0%' : '100%'} y2={vertical ? '100%' : '0%'}>
      {colors.map((color, i) => <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />)}
    </linearGradient>
  )

  return (
    <svg viewBox="0 0 400 350" className="w-full h-full" fill="none" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        {gradient('metal', ['#534f4c', '#f7ede0', '#a5a39e', '#fffbf1', '#bbbcb9', '#575858', '#bfb8ad', '#58524b'])}
        {gradient('bright', ['#b1aaa0', '#fffaf0', '#e6e4da', '#afb0ac'], true)}
        {gradient('satin', ['#696963', '#b7b9b7', '#d2d2ca', '#858784'], true)}
        {gradient('dark', ['#423e39', '#888984', '#565854', '#33322f'], true)}
        {gradient('bakelite', ['#635b52', '#2d2b29', '#131313', '#272420', '#131210'], true)}
        {gradient('interior', ['#29201b', '#695c50', '#463c35', '#211b17'])}
        {gradient('brew', ['#b96122', '#773313', '#431909', '#251009'], true)}
        {gradient('water', ['#6bc4d1', '#27657a', '#153c53'], true)}
        {gradient('fire', ['#ffbb62', '#fff2cc', '#70dbff', '#2879df'], true)}
        <radialGradient id={id('glow')}>
          <stop stopColor="#ff9b3b" /><stop offset="1" stopColor="#ff6e19" stopOpacity="0" />
        </radialGradient>
        <clipPath id={id('collector')}><path d="M115 95H253L233 182H135Z" /></clipPath>
        <clipPath id={id('boiler')}><path d="M139 207H229L249 278H119Z" /></clipPath>
      </defs>

      {/* Cast iron hob and gas ring */}
      <ellipse cx="184" cy="329" rx="136" ry="13" fill="#100a06" opacity=".42" />
      <path d="M71 316Q71 301 184 301T297 316V324Q297 337 184 337T71 324Z" fill={paint('bakelite')} stroke="#726258" />
      <ellipse cx="184" cy="316" rx="113" ry="12" fill="#433b34" stroke="#8a7969" />
      <ellipse cx="184" cy="314" rx="82" ry="9" fill="#161513" stroke="#181411" strokeWidth="6" />
      {hot > 0 && <g>
        <ellipse cx="184" cy="296" rx="128" ry="42" fill={paint('glow')} opacity={hot * .85} />
        {Array.from({ length: 15 }, (_, i) => {
          const h = 10 + (23 + (i % 3) * 5) * hot
          return <g key={i} transform={`translate(${86 + 14 * i} ${318 - (i - 7) ** 2 * .17})`}>
            <path d={`M-6 0Q-9 -6 0 ${-h}Q10 -5 6 0Q0 5 -6 0`} fill={paint('fire')}>
              <animateTransform attributeName="transform" type="scale" values="1 1;.88 .78;1 1" dur={`${.24 + .03 * (i % 5)}s`} begin={`${-i * .14}s`} repeatCount="indefinite" />
            </path>
          </g>
        })}
      </g>}
      {[1, -1].map(side => <path key={side} transform={`translate(184 0) scale(${side} 1)`} d="M69 285H105L116 317H98L92 296H69Z" fill={paint('bakelite')} stroke="#80766a" />)}

      {/* Handle, hinge and pour lip */}
      <path d="M257 76L310 71Q320 70 325 81L350 140Q354 150 346 161L301 222Q298 226 290 223L278 217L320 149L300 99L255 105Z" fill={paint('bakelite')} stroke="#776d60" strokeWidth="2" />
      <path d="M273 81L309 78Q315 78 318 85L342 143Q345 149 341 155L299 215" stroke="#81796e" strokeWidth="3" opacity=".6" />
      <path d="M278 217L288 216L331 149L306 91L257 96V105L300 99L320 149Z" fill="#100f0e" />
      <rect x="253" y="66" width="29" height="28" rx="4" fill={metal} stroke="#403c37" />
      <circle cx="272" cy="76" r="5" fill={paint('bright')} stroke="#514a43" />
      <path d="M116 78L48 69L65 86L107 148L130 144Z" fill={paint('satin')} stroke="#4d4944" strokeWidth="2" />
      <path d="M49 69L96 87L108 142L65 86Z" fill={paint('bright')} />
      <path d="M49 69L95 76L108 89Z" fill="#4f4b46" stroke="#e9dcc9" strokeWidth="2" />

      {/* Octagonal castings */}
      <path d="M90 80H278L248 188L230 193H138L120 188Z" fill={paint('satin')} stroke="#514d47" strokeWidth="2" />
      <path d="M90 80H111L133 190L120 188Z" fill={paint('dark')} />
      <path d="M111 80H149L161 192L133 190Z" fill={paint('bright')} />
      <path d="M219 80H257L235 190L207 192Z" fill={paint('dark')} />
      <path d="M257 80H278L248 188L235 190Z" fill={paint('satin')} />
      <path d="M111 83L133 188M149 83L161 190M219 83L207 190M257 83L235 188" stroke="#fff9e8" strokeOpacity=".65" />
      <path d="M121 202H247L275 280L271 288L223 294H145L97 288L93 280Z" fill={paint('satin')} stroke="#494640" strokeWidth="2" />
      <path d="M121 202H134L114 286L97 287L93 280Z" fill={paint('dark')} />
      <path d="M134 202H161L149 291L114 286Z" fill={paint('bright')} />
      <path d="M207 202H234L254 286L219 291Z" fill={paint('dark')} />
      <path d="M234 202L254 286L271 287L275 280L247 202Z" fill={paint('satin')} />
      <path d="M134 203L114 285M161 203L149 290M207 203L219 290M234 203L254 285" stroke="#fff9e8" strokeOpacity=".65" />
      <path d="M94 280L149 287H219L274 280L271 288L223 294H145L97 288Z" fill={metal} />
      <path d="M97 286L145 293H223L271 286" stroke="#ffac53" opacity={hot} strokeWidth="3" />
      <path d="M120 188L159 191H209L248 188V201L209 205H159L120 201Z" fill={metal} stroke="#3b3530" />
      <path d="M120 194L159 197H209L248 194" stroke="#25221f" strokeWidth="3" />
      <circle cx="117" cy="225" r="8" fill="#aa763b" stroke="#493324" />
      <circle cx="116" cy="224" r="5" fill="#efca88" /><circle cx="115" cy="224" r="2" fill="#3f2b19" />

      {!cutaway && !upperOnly && <g transform="translate(184 137) rotate(30)" opacity=".67">
        <ellipse rx="13" ry="18" stroke="#ebe7df" strokeWidth="2" fill="#55524e" />
        <path d="M0 -17C-11 1 11 -1 0 17" stroke="#dedbd4" strokeWidth="2" />
      </g>}
      {cutaway && <>
        <path d="M139 207H229L249 278H119Z" stroke={metal} strokeWidth="6" />
        <g clipPath={paint('boiler')}>
          <rect x="118" y="207" width="132" height="72" fill={paint('interior')} />
          <rect x="118" y={water} width="132" height="52" fill={paint('water')} />
          <path d={`M119 ${water}h130`} stroke="#b9f1fa" strokeWidth="2" />
          {steam > 0 && quality !== 'low' && Array.from({ length: quality === 'high' ? 12 : 6 }, (_, i) => <circle key={i} cx={133 + (i * 37) % 103} cy="279" r={1 + i % 3} stroke="#c2f5ff" opacity={steam * .75}>
            <animate attributeName="cy" values={`279;${water + 2}`} dur={`${1.3 - steam * .6}s`} begin={`${-i * .26}s`} repeatCount="indefinite" />
          </circle>)}
          <path d="M149 207H219V222L191 235V273H177V235L149 222Z" fill={metal} stroke="#322f2a" />
          <path d="M184 273V213" stroke="#234f5f" strokeWidth="6" />
          {pouring && <path d="M184 273V212" stroke="#a6dfed" strokeWidth="3" strokeDasharray="5 8">
            <animate attributeName="stroke-dashoffset" from="13" to="0" dur=".35s" repeatCount="indefinite" />
          </path>}
          <path d="M152 207H216V219H152Z" fill="#522609" stroke="#a46636" strokeWidth="2" />
          <path d="M153 211H216M157 216H214" stroke="#c08852" strokeDasharray="1 5" />
        </g>
      </>}
      {(cutaway || upperOnly) && <>
        <path d="M115 95H253L233 182H135Z" stroke={metal} strokeWidth="6" />
        <g clipPath={paint('collector')}>
          <rect x="114" y="94" width="140" height="90" fill={paint('interior')} />
          <path d="M163 183L173 163L177 113H191L195 163L205 183Z" fill={metal} stroke="#2d2721" />
          <rect x="173" y="110" width="22" height="8" rx="2" fill={metal} />
          {pouring && [-1, 1].map(side => {
            const stream = `M${184 + side * 8} 115q${side * (14 + jet * 10)} ${-10 - jet * 15} ${side * (16 + jet * 12)} 14V184`
            return <g key={side}>
              <path d={stream} stroke="#a8501c" strokeWidth={3 + jet * 4} strokeDasharray={sputtering ? '8 6' : undefined}>
                {sputtering && <animate attributeName="stroke-dashoffset" from="14" to="0" dur=".15s" repeatCount="indefinite" />}
              </path>
              <path d={stream} stroke="#ffc36a" strokeWidth="2" strokeDasharray="4 10">
                <animate attributeName="stroke-dashoffset" from="14" to="0" dur={`${.28 - .17 * jet}s`} repeatCount="indefinite" />
              </path>
            </g>
          })}
          {fill > 0 && <g transform={`translate(184 ${level})`}>
            <rect x="-72" width="144" height="80" fill={paint('brew')} />
            <ellipse rx="70" ry="4" fill="#ce7f35" stroke="#f2bb6c" strokeWidth="2" />
            <path d="M-39 0Q-26 -3 -12 0M3 1H20M34 0H42" stroke="#ffe0a8" strokeWidth="2" />
          </g>}
        </g>
      </>}

      {/* Hinged lid and finial */}
      <path d="M89 76L158 51H210L279 76V82L220 87H148L89 82Z" fill={metal} stroke="#4b4742" strokeWidth="2" />
      <path d="M89 76L158 51H210L279 76L220 81H148Z" fill={paint('bright')} />
      <path d="M158 51L110 78L148 81L174 51Z" fill="#fffaed" />
      <path d="M194 51L220 81L258 78L210 51Z" fill="#777971" />
      <path d="M89 76L148 81H220L279 76" stroke="#fff7e4" strokeWidth="2" />
      <ellipse cx="184" cy="53" rx="24" ry="5" fill="#54514d" />
      <path d="M163 33Q161 26 168 25H200Q207 26 205 33L198 53Q184 57 170 53Z" fill={paint('bakelite')} stroke="#73695f" />
      <path d="M168 30H199M169 35L174 48" stroke="#94897b" strokeWidth="2" opacity=".6" />
      {steam > 0 && [0, 1, 2].map(i => <path key={i} d={`M${55 + 9 * i} 61q-9 -9 0 -18t0 -18`} stroke="#fff3da" strokeWidth={(plume ? 5 : 3) + i}>
        <animate attributeName="opacity" values={`0;${steam * (plume ? .95 : .55)};0`} dur={steamDuration} begin={`${-.8 * i}s`} repeatCount="indefinite" />
        <animateTransform attributeName="transform" type="translate" values="0 5;-10 -22" dur={steamDuration} begin={`${-.8 * i}s`} repeatCount="indefinite" />
      </path>)}
    </svg>
  )
}
