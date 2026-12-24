import { motion, useReducedMotion } from 'motion/react'

interface RibbonDef {
  id: string
  viewBox: string
  insetClass: string
  mainPath: string
  mainWidth: number
  highlightPath: string
  highlightWidth: number
  mainStops: ReadonlyArray<{ offset?: string; color: string; opacity: number }>
  hiStops: ReadonlyArray<{ offset?: string; color: string; opacity: number }>
  hiY1: number
  hiY2: number
  animate: { x: number[]; y: number[] }
  times: number[]
}

const RIBBON_DEFS: readonly RibbonDef[] = [
  {
    id: 'deep-emerald',
    viewBox: '0 0 1616 856',
    insetClass: 'inset-[0_-12.22%_-30.09%_0]',
    mainPath:
      'M1568 808C1439 680 1340 745 1192 668C1066 602 1087 514 1178 443C1257 381 1255 312 1151 278C1086 254 1031 241 966 204',
    mainWidth: 96,
    highlightPath:
      'M1565 790C1436 662 1337 727 1189 650C1063 584 1084 496 1175 425C1254 363 1252 294 1148 260C1083 236 1028 223 963 186',
    highlightWidth: 2,
    mainStops: [
      { color: '#11685D', opacity: 0.87 },
      { offset: '0.41', color: '#41B596', opacity: 0.96 },
      { offset: '0.73', color: '#36A486', opacity: 0.78 },
      { offset: '1', color: '#36A486', opacity: 0 },
    ],
    hiStops: [
      { color: '#BBFFE8', opacity: 0 },
      { offset: '0.48', color: '#E2FFF1', opacity: 0.43 },
      { offset: '1', color: '#E2FFF1', opacity: 0 },
    ],
    hiY1: 632,
    hiY2: 222,
    animate: { x: [0, 12, -8.16, 0], y: [0, -5.04, 7.68, 0] },
    times: [0, 0.23, 0.66, 1],
  },
  {
    id: 'teal',
    viewBox: '0 0 1643.5 748.505',
    insetClass: 'inset-[0_-14.13%_-13.75%_0]',
    mainPath:
      'M1610 715C1490 696 1387 692 1267 617C1156 549 1164 497 1215 442C1289 361 1234 309 1144 280C1086 262 1031 241 966 204',
    mainWidth: 67,
    highlightPath:
      'M1607 702C1487 683 1384 679 1264 604C1153 536 1161 484 1212 429C1286 348 1231 296 1141 267C1083 249 1028 228 963 191',
    highlightWidth: 2,
    mainStops: [
      { color: '#147D6D', opacity: 0.87 },
      { offset: '0.41', color: '#5DD8B5', opacity: 0.96 },
      { offset: '0.73', color: '#3CB393', opacity: 0.78 },
      { offset: '1', color: '#3CB393', opacity: 0 },
    ],
    hiStops: [
      { color: '#BBFFE8', opacity: 0 },
      { offset: '0.48', color: '#E2FFF1', opacity: 0.43 },
      { offset: '1', color: '#E2FFF1', opacity: 0 },
    ],
    hiY1: 637,
    hiY2: 227,
    animate: { x: [0, 10, -6.8, 0], y: [0, -4.2, 6.4, 0] },
    times: [0, 0.26, 0.68, 1],
  },
  {
    id: 'jade',
    viewBox: '0 0 1573.5 658',
    insetClass: 'inset-[0_-9.27%_0_0]',
    mainPath:
      'M1550 598C1462 604 1407 606 1335 551C1266 496 1264 468 1278 428C1309 344 1224 306 1140 277C1078 256 1031 241 966 204',
    mainWidth: 47,
    highlightPath:
      'M1547 589C1459 595 1404 597 1332 542C1263 487 1261 459 1275 419C1306 335 1221 297 1137 268C1075 247 1028 232 963 195',
    highlightWidth: 1.35,
    mainStops: [
      { color: '#30A990', opacity: 0.87 },
      { offset: '0.41', color: '#A0F2D5', opacity: 0.96 },
      { offset: '0.73', color: '#57CAAE', opacity: 0.78 },
      { offset: '1', color: '#57CAAE', opacity: 0 },
    ],
    hiStops: [
      { color: '#BBFFE8', opacity: 0 },
      { offset: '0.48', color: '#E2FFF1', opacity: 0.65 },
      { offset: '1', color: '#E2FFF1', opacity: 0 },
    ],
    hiY1: 641,
    hiY2: 231,
    animate: { x: [0, 9, -6.12, 0], y: [0, -3.78, 5.76, 0] },
    times: [0, 0.29, 0.7, 1],
  },
  {
    id: 'mint',
    viewBox: '0 0 1534.5 658',
    insetClass: 'inset-[0_-6.56%_0_0]',
    mainPath:
      'M1520 485C1483 527 1423 529 1381 501C1337 470 1326 425 1300 384C1268 335 1207 303 1133 276C1072 252 1031 241 966 204',
    mainWidth: 29,
    highlightPath:
      'M1517 479C1480 521 1420 523 1378 495C1334 464 1323 419 1297 378C1265 329 1204 297 1130 270C1069 246 1028 235 963 198',
    highlightWidth: 1.35,
    mainStops: [
      { color: '#65D6B4', opacity: 0.87 },
      { offset: '0.41', color: '#D3FBE8', opacity: 0.96 },
      { offset: '0.73', color: '#91E9CD', opacity: 0.78 },
      { offset: '1', color: '#91E9CD', opacity: 0 },
    ],
    hiStops: [
      { color: '#BBFFE8', opacity: 0 },
      { offset: '0.48', color: '#E2FFF1', opacity: 0.65 },
      { offset: '1', color: '#E2FFF1', opacity: 0 },
    ],
    hiY1: 644,
    hiY2: 234,
    animate: { x: [0, 7, -4.76, 0], y: [0, -2.94, 4.48, 0] },
    times: [0, 0.32, 0.72, 1],
  },
]

export function RibbonBackdrop() {
  const prefersReducedMotion = useReducedMotion()

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <motion.div
        className="absolute left-0 top-0 h-[658px] w-full min-w-[1440px]"
        initial={{ opacity: 1 }}
        animate={prefersReducedMotion ? { opacity: 1 } : { opacity: [1, 0.79, 1] }}
        transition={
          prefersReducedMotion
            ? undefined
            : { duration: 10, times: [0, 0.48, 1], ease: 'easeInOut', repeat: Infinity }
        }
      >
        <div className="absolute inset-[-10.49%_-16.53%_-9.88%_0]">
          <svg
            preserveAspectRatio="none"
            viewBox="0 0 1678 792"
            fill="none"
            className="block size-full"
          >
            <path
              d="M1138 792C1436.23 792 1678 614.705 1678 396C1678 177.295 1436.23 0 1138 0C839.766 0 598 177.295 598 396C598 614.705 839.766 792 1138 792Z"
              fill="url(#apapo-hero-glow)"
            />
            <defs>
              <radialGradient
                id="apapo-hero-glow"
                cx="0"
                cy="0"
                r="1"
                gradientUnits="userSpaceOnUse"
                gradientTransform="translate(1138 396) scale(540 396)"
              >
                <stop stopColor="#239977" stopOpacity="0.82" />
                <stop offset="0.42" stopColor="#15785E" stopOpacity="0.56" />
                <stop offset="1" stopColor="#0B4E45" stopOpacity="0" />
              </radialGradient>
            </defs>
          </svg>
        </div>
      </motion.div>

      {RIBBON_DEFS.map((ribbon) => (
        <motion.div
          key={ribbon.id}
          className="absolute left-0 top-0 h-[658px] w-full min-w-[1440px]"
          style={{ transformOrigin: '50% 50%' }}
          initial={{ x: 0, y: 0 }}
          animate={prefersReducedMotion ? { x: 0, y: 0 } : ribbon.animate}
          transition={
            prefersReducedMotion
              ? undefined
              : {
                  duration: 10,
                  times: ribbon.times,
                  ease: 'easeInOut',
                  repeat: Infinity,
                }
          }
        >
          <div className={`absolute ${ribbon.insetClass}`}>
            <svg
              preserveAspectRatio="none"
              viewBox={ribbon.viewBox}
              fill="none"
              className="block size-full overflow-visible"
            >
              <path
                d={ribbon.mainPath}
                strokeWidth={ribbon.mainWidth}
                strokeLinecap="round"
                stroke={`url(#ribbon-main-${ribbon.id})`}
              />
              <path
                d={ribbon.highlightPath}
                strokeWidth={ribbon.highlightWidth}
                strokeLinecap="round"
                stroke={`url(#ribbon-hi-${ribbon.id})`}
              />
              <defs>
                <linearGradient
                  id={`ribbon-main-${ribbon.id}`}
                  x1="1510"
                  y1="605"
                  x2="1000"
                  y2="203"
                  gradientUnits="userSpaceOnUse"
                >
                  {ribbon.mainStops.map((stop, idx) => (
                    <stop
                      key={idx}
                      offset={stop.offset}
                      stopColor={stop.color}
                      stopOpacity={stop.opacity}
                    />
                  ))}
                </linearGradient>
                <linearGradient
                  id={`ribbon-hi-${ribbon.id}`}
                  x1="1522"
                  y1={ribbon.hiY1}
                  x2="1017"
                  y2={ribbon.hiY2}
                  gradientUnits="userSpaceOnUse"
                >
                  {ribbon.hiStops.map((stop, idx) => (
                    <stop
                      key={idx}
                      offset={stop.offset}
                      stopColor={stop.color}
                      stopOpacity={stop.opacity}
                    />
                  ))}
                </linearGradient>
              </defs>
            </svg>
          </div>
        </motion.div>
      ))}
    </div>
  )
}

export function StaticFourBankRibbons() {
  return (
    <svg
      aria-hidden="true"
      preserveAspectRatio="none"
      viewBox="0 0 350 250"
      fill="none"
      className="pointer-events-none absolute -left-px -top-px h-[250px] w-[350px]"
    >
      <g clipPath="url(#mobile-static-ribbons-clip)">
        <path
          d="M404 258C470 146 175 245 250 108C319 8 349 69 378 17"
          strokeWidth="28"
          stroke="#40AD94"
          strokeOpacity="0.6"
        />
        <path
          d="M420 241C450 157 194 234 264 108C326 8 356 69 378 17"
          strokeWidth="20"
          stroke="#69CBB0"
          strokeOpacity="0.6"
        />
        <path
          d="M436 224C430 168 213 223 278 108C333 8 363 69 378 17"
          strokeWidth="14"
          stroke="#92E0C7"
          strokeOpacity="0.6"
        />
        <path
          d="M452 207C410 179 232 212 292 108C340 8 370 69 378 17"
          strokeWidth="8"
          stroke="#C1F4DF"
          strokeOpacity="0.6"
        />
      </g>
      <defs>
        <clipPath id="mobile-static-ribbons-clip">
          <rect width="350" height="250" fill="white" />
        </clipPath>
      </defs>
    </svg>
  )
}
