'use strict';
/* The flags of the countries (the user: "country flags at the border posts"), drawn in code: a line of short commands
   each, on a field 1.5 wide and 1 high (all of them 3 : 2 here), y down. What is too small to be seen on a mast — coats
   of arms, writing — is a hint of itself. `FLAGS.paint(g, iso, x, y, w, h)` draws one on a 2D canvas; `trio(iso)`: its
   three first colours (a boundary post's stripes). Every country with a city in js/data has one (tests/border.spec.js).
     h:RWB[/1,2,1] stripes across, v: upright ones (their widths)   f:R the whole field
     t:B,.75       a triangle from the hoist, that deep             b:R,x,y,w,h a box
     d:R,x,y,r     a disc          o:R,x,y,r,w a ring               e:R,x,y,rx,ry an ellipse
     s:Y,x,y,r[,points,inner,turn] a star                           S: its outline
     r:Y,x,y,R,r,n n stars on a circle (a R, r negative: discs)     p:G,x1,y1,x2,y2… a polygon
     x:W,x,y,w     a cross through (x, y), X:W,w one corner to corner, k:R,x,y,r,w a small one
     c:W,x,y,r,dx,k[,turn] a crescent: its hollow k of its size, moved by dx
     a:Y,x,y,r,w,from,to an arc, in turns                           z:W,w,n a serrated band at the hoist
     q:R,W,x,y,s,n n × n squares    n:RW,k k stripes in turn        i: a call by name (UNION, STARS, YIN, EAGLE …) */
const FLAGS = (() => {
  const INK = {
    R: '#d0202e',
    W: '#f7f7f5',
    B: '#1f4fa8',
    N: '#0c2a6e',
    G: '#128a40',
    D: '#04603a',
    Y: '#fccf1a',
    K: '#17181a',
    S: '#62aee4',
    T: '#12a7c6',
    O: '#f0861e',
    M: '#8c1736',
    L: '#7a5230',
  };
  // prettier-ignore
  const SPEC = {
    AE: 'h:GWK b:R,0,0,.4,1',
    AF: 'v:KRG o:W,.75,.5,.17,.03 b:W,.68,.44,.14,.12 d:W,.75,.42,.05',
    AL: 'f:R i:EAGLE,K,.75,.5,.4',
    AM: 'h:RBO',
    AO: 'h:RK a:Y,.76,.5,.2,.05,-.25,.25 s:Y,.74,.42,.1 p:Y,.56,.6,.6,.56,.92,.74,.88,.79',
    AR: 'h:SWS s:Y,.75,.5,.12,16,.7',
    AT: 'h:RWR',
    AU: 'f:N i:UNION,.75,.5 s:W,.375,.76,.14,7,.45 s:W,1.125,.17,.07,7,.45 s:W,1.125,.84,.07,7,.45 s:W,.93,.45,.07,7,.45 s:W,1.3,.4,.07,7,.45 s:W,1.2,.56,.04',
    AZ: 'h:TRG c:W,.71,.5,.14,.045,.82 s:W,.83,.5,.07,8,.6',
    BA: 'f:N p:Y,.45,0,1.2,0,1.2,1 s:W,.37,.06,.06 s:W,.5,.24,.06 s:W,.63,.42,.06 s:W,.77,.6,.06 s:W,.9,.78,.06 s:W,1.03,.95,.06',
    BD: 'f:D d:R,.68,.5,.3',
    BE: 'v:KYR',
    BF: 'h:RG s:Y,.75,.5,.19',
    BG: 'h:WGR',
    BH: 'f:R z:W,.45,5',
    BI: 'f:G p:R,0,0,1.5,0,.75,.5 p:R,0,1,1.5,1,.75,.5 X:W,.15 d:W,.75,.5,.27 s:R,.75,.37,.08,6,.58 s:R,.64,.58,.08,6,.58 s:R,.86,.58,.08,6,.58',
    BJ: 'h:YR b:G,0,0,.6,1',
    BN: 'f:Y p:W,0,0,1.5,.62,1.5,.82,0,.2 p:K,0,.2,1.5,.82,1.5,1,0,.38 a:R,.75,.52,.16,.05,.02,.48 b:R,.725,.32,.05,.38 p:R,.6,.36,.75,.28,.9,.36,.75,.33',
    BO: 'h:RYG d:G,.75,.5,.1 d:R,.75,.5,.06',
    BR: 'f:G p:Y,.13,.5,.75,.09,1.37,.5,.75,.91 d:N,.75,.5,.24 a:W,.68,.85,.42,.05,-.29,-.14',
    BS: 'h:TYT t:K,.7',
    BT: 'f:O p:Y,0,0,1.5,0,0,1 p:W,.2,.78,.42,.62,.55,.68,.72,.46,.88,.5,1.08,.24,1.3,.2,1.16,.36,.98,.62,.8,.6,.64,.8,.46,.74,.3,.88',
    BW: 'f:#75b2dd b:W,0,.35,1.5,.3 b:K,0,.41,1.5,.18',
    BY: 'h:RG/2,1 b:W,0,0,.18,1 s:R,.09,.12,.08,4,.5 s:R,.09,.37,.08,4,.5 s:R,.09,.62,.08,4,.5 s:R,.09,.87,.08,4,.5',
    BZ: 'f:B b:R,0,0,1.5,.1 b:R,0,.9,1.5,.1 d:W,.75,.5,.34 o:G,.75,.5,.29,.03 b:L,.63,.4,.08,.2 b:L,.79,.4,.08,.2 b:G,.72,.36,.06,.24',
    CA: 'v:RWR/1,2,1 i:LEAF,R,.75,.5,.36',
    CD: 'f:#1a7fe0 p:Y,0,.78,1.18,0,1.5,0,1.5,.22,.32,1,0,1 p:R,0,.86,1.3,0,1.5,0,1.5,.14,.2,1,0,1 s:Y,.24,.24,.18',
    CF: 'h:BWGY b:R,.65,0,.2,1 s:Y,.25,.125,.1',
    CG: 'f:Y p:G,0,0,1,0,0,1 p:R,1.5,0,1.5,1,.5,1',
    CH: 'f:R b:W,.65,.2,.2,.6 b:W,.45,.4,.6,.2',
    CI: 'v:OWG',
    CL: 'h:WR b:B,0,0,.5,.5 s:W,.25,.25,.14',
    CM: 'v:GRY s:Y,.75,.5,.14',
    CN: 'f:R s:Y,.25,.25,.16 s:Y,.5,.1,.055,5,.38,.06 s:Y,.6,.2,.055,5,.38,.12 s:Y,.6,.35,.055 s:Y,.5,.45,.055,5,.38,.06',
    CO: 'h:YBR/2,1,1',
    CR: 'h:BWRWB/1,1,2,1,1',
    CU: 'h:BWBWB t:R,.87 s:W,.29,.5,.15',
    CV: 'f:N b:W,0,.5,1.5,.25 b:R,0,.583,1.5,.083 r:Y,.56,.625,.25,.05,10',
    CW: 'f:N b:Y,0,.62,1.5,.13 s:W,.2,.2,.09 s:W,.38,.36,.13',
    CY: 'f:W p:O,.45,.5,.52,.42,.72,.4,.8,.32,1.12,.2,.95,.4,.98,.5,.82,.56,.6,.6 a:D,.75,.55,.24,.04,.06,.22 a:D,.75,.55,.24,.04,.28,.44',
    CZ: 'h:WR t:B,.75',
    DE: 'h:KRY',
    DJ: 'h:SG t:W,.87 s:R,.28,.5,.13',
    DK: 'f:R x:W,.52,.5,.14',
    DO: 'f:B b:R,.75,0,.75,.5 b:R,0,.5,.75,.5 x:W,.75,.5,.17 d:G,.75,.5,.07 d:R,.75,.5,.04',
    DZ: 'v:GW c:R,.74,.5,.25,.07,.8 s:R,.86,.5,.12',
    EC: 'h:YBR/2,1,1 e:S,.75,.48,.1,.14 a:L,.75,.32,.13,.05,.53,.97',
    EE: 'h:#3f86d0,K,W',
    EG: 'h:RWK p:#c9992a,.68,.38,.75,.35,.82,.38,.81,.56,.87,.65,.63,.65,.69,.56',
    EH: 'h:KWG t:R,.5 c:R,.88,.5,.12,.04,.8 s:R,.95,.5,.07',
    ER: 'h:GS p:R,0,0,1.5,.5,0,1 o:Y,.4,.5,.2,.03 b:Y,.385,.38,.03,.24 d:Y,.4,.45,.07',
    ES: 'h:RYR/1,2,1 b:R,.4,.4,.07,.2 b:W,.47,.4,.07,.2 b:#c9992a,.4,.33,.14,.06',
    ET: 'h:GYR d:B,.75,.5,.25 S:Y,.75,.5,.19,.02',
    FI: 'f:W x:B,.54,.5,.18',
    FR: 'v:BWR',
    GA: 'h:GYB',
    GB: 'i:UNION,1.5,1',
    GE: 'f:W x:R,.75,.5,.17 k:R,.33,.21,.09,.05 k:R,1.17,.21,.09,.05 k:R,.33,.79,.09,.05 k:R,1.17,.79,.09,.05',
    GH: 'h:RYG s:K,.75,.5,.17',
    GM: 'h:RWNWG/6,1,4,1,6',
    GN: 'v:RYG',
    GQ: 'h:GWR t:B,.38 b:#9aa0a4,.69,.42,.12,.13 d:G,.75,.46,.05',
    GR: 'n:BW,9 b:B,0,0,.555,.555 b:W,.222,0,.111,.555 b:W,0,.222,.555,.111',
    GT: 'v:SWS o:G,.75,.5,.11,.03 b:W,.7,.36,.1,.08 d:R,.75,.5,.04',
    GW: 'h:YG b:R,0,0,.5,1 s:K,.25,.5,.15',
    GY: 'f:G p:W,0,0,1.5,.5,0,1 p:Y,0,.04,1.4,.5,0,.96 p:K,0,0,.78,.5,0,1 p:R,0,.05,.7,.5,0,.95',
    HK: 'f:R r:W,.75,.5,.16,-.105,5 d:R,.75,.5,.03',
    HN: 'h:TWT s:T,.75,.5,.06 s:T,.55,.42,.06 s:T,.95,.42,.06 s:T,.55,.58,.06 s:T,.95,.58,.06',
    HR: 'h:RWB q:R,W,.62,.34,.26,5 b:S,.62,.27,.26,.06',
    HT: 'h:BR b:W,.55,.34,.4,.32 p:G,.75,.38,.85,.5,.65,.5 b:L,.735,.48,.03,.12 b:G,.6,.6,.3,.03',
    HU: 'h:RWG',
    ID: 'h:RW',
    IE: 'v:GWO',
    IL: 'f:W b:B,0,.09,1.5,.13 b:B,0,.78,1.5,.13 i:DAVID,B,.75,.5,.2',
    IN: 'h:OWG o:N,.75,.5,.13,.025 d:N,.75,.5,.03 k:N,.75,.5,.12,.012',
    IQ: 'h:RWK b:D,.42,.44,.16,.1 b:D,.66,.42,.18,.12 b:D,.92,.44,.16,.1',
    IR: 'h:GWR a:R,.75,.5,.09,.03,-.4,.4 b:R,.735,.4,.03,.2 b:W,0,.325,1.5,.012 b:W,0,.665,1.5,.012',
    IS: 'f:B x:W,.53,.5,.22 x:R,.53,.5,.11',
    IT: 'v:GWR',
    JM: 'f:K p:G,0,0,1.5,0,.75,.5 p:G,0,1,1.5,1,.75,.5 X:Y,.17',
    JO: 'h:KWG t:R,.75 s:W,.25,.5,.08,7,.5',
    JP: 'f:W d:R,.75,.5,.3',
    KE: 'h:KWRWG/6,1,6,1,6 p:W,.55,.2,.6,.17,.95,.8,.9,.83 p:W,.95,.2,.9,.17,.55,.8,.6,.83 e:R,.75,.5,.13,.3 e:K,.62,.5,.05,.2 e:K,.88,.5,.05,.2 e:W,.75,.5,.03,.1',
    KG: 'f:R s:Y,.75,.5,.32,28,.74 d:R,.75,.5,.18 d:Y,.75,.5,.16 X:R,0 a:R,.75,.36,.2,.015,.13,.37 a:R,.75,.64,.2,.015,-.37,-.13',
    KH: 'h:BRB/1,2,1 p:W,.48,.68,.48,.6,.53,.6,.55,.46,.58,.6,.68,.6,.68,.5,.75,.33,.82,.5,.82,.6,.92,.6,.95,.46,.97,.6,1.02,.6,1.02,.68',
    KP: 'h:BWRWB/6,2,22,2,6 d:W,.52,.5,.2 s:R,.52,.5,.19',
    KR: 'f:W i:YIN,.75,.5,.25',
    KW: 'h:GWR p:K,0,0,.38,.333,.38,.667,0,1',
    KZ: 'f:#12abc8 s:Y,.78,.42,.24,30,.75 o:#12abc8,.78,.42,.17,.015 p:Y,.4,.56,.62,.7,.78,.68,.94,.7,1.16,.56,1.02,.74,.78,.8,.54,.74 b:Y,.05,0,.03,1 s:Y,.1,.1,.06,4,.5 s:Y,.1,.3,.06,4,.5 s:Y,.1,.5,.06,4,.5 s:Y,.1,.7,.06,4,.5 s:Y,.1,.9,.06,4,.5',
    LA: 'h:RBR/1,2,1 d:W,.75,.5,.2',
    LB: 'h:RWR/1,2,1 p:G,.75,.28,.86,.42,.81,.42,.93,.56,.86,.56,.98,.66,.52,.66,.64,.56,.57,.56,.69,.42,.64,.42 b:L,.72,.66,.06,.06',
    LK: 'f:Y b:G,.07,.08,.2,.84 b:O,.27,.08,.2,.84 b:M,.53,.08,.9,.84 p:Y,.7,.78,.72,.55,.68,.4,.8,.34,.86,.42,1.08,.44,1.2,.3,1.24,.36,1.16,.5,1.2,.78,1.12,.78,1.08,.6,.9,.6,.86,.78 b:Y,.72,.2,.03,.3',
    LR: 'n:RW,11 b:B,0,0,.46,.4545 s:W,.23,.23,.16',
    LS: 'h:BWG/3,4,3 p:K,.75,.36,.78,.44,.92,.6,.92,.64,.58,.64,.58,.6,.72,.44',
    LT: 'h:YGR',
    LU: 'h:RWS',
    LV: 'h:MWM/2,1,2',
    LY: 'h:RKG/1,2,1 c:W,.72,.5,.13,.04,.8 s:W,.84,.5,.07',
    MA: 'f:R S:D,.75,.52,.24,.045',
    MC: 'h:RW',
    MD: 'v:BYR p:#a8622a,.66,.36,.84,.36,.88,.56,.75,.7,.62,.56 b:R,.7,.42,.1,.09 b:B,.7,.51,.1,.09',
    ME: 'f:#d4a62a b:R,.05,.05,1.4,.9 i:EAGLE,#d4a62a,.75,.5,.36',
    MG: 'h:RG b:W,0,0,.5,1',
    MK: 'f:R i:RAYS,Y,.75,.5 d:R,.75,.5,.19 d:Y,.75,.5,.155',
    ML: 'v:GYR',
    MM: 'h:YGR s:W,.75,.53,.42',
    MN: 'v:RBR b:Y,.13,.45,.05,.42 b:Y,.32,.45,.05,.42 d:Y,.25,.56,.05 d:Y,.25,.74,.05 b:Y,.2,.64,.1,.03 c:Y,.25,.33,.09,.05,1,.25 d:Y,.25,.27,.05 p:Y,.25,.1,.29,.2,.21,.2',
    MO: 'f:#0a7a5c r:W,.75,.52,.1,-.07,5 s:Y,.75,.2,.07 s:Y,.55,.27,.045 s:Y,.95,.27,.045 b:W,.55,.66,.4,.025 b:W,.6,.72,.3,.025',
    MR: 'f:D b:R,0,0,1.5,.15 b:R,0,.85,1.5,.15 c:Y,.75,.46,.25,.09,.96,-.25 s:Y,.75,.37,.09',
    MU: 'h:RBYG',
    MV: 'f:R b:D,.25,.25,1,.5 c:W,.77,.5,.17,.06,.92,.5',
    MW: 'h:KRG s:R,.75,.33,.24,24,.75 b:R,0,.333,1.5,.334',
    MX: 'v:GWR o:G,.75,.53,.13,.03 b:W,.6,.36,.3,.14 p:L,.66,.42,.76,.36,.85,.44,.8,.58,.7,.58',
    MY: 'n:RW,14 b:N,0,0,.75,.571 c:Y,.3,.29,.2,.07,.86 s:Y,.5,.29,.15,14,.6',
    MZ: 'h:GWKWY/6,1,6,1,6 t:R,.62 s:Y,.21,.5,.16 p:K,.12,.58,.29,.4,.31,.42,.14,.6',
    NA: 'f:R p:W,0,0,1.5,0,0,1 p:W,1.5,0,1.5,1,0,1 p:R,0,.82,1.25,0,1.5,0,1.5,.18,.25,1,0,1 p:B,0,0,1.1,0,0,.72 p:G,1.5,.28,1.5,1,.4,1 s:Y,.28,.26,.17,12,.55',
    NE: 'h:OWG d:O,.75,.5,.13',
    NG: 'v:GWG',
    NI: 'h:#3f7fd0,W,#3f7fd0 p:#c9992a,.75,.38,.85,.58,.65,.58 p:S,.75,.44,.8,.55,.7,.55',
    NL: 'h:#ae1c28,W,#21468b',
    NO: 'f:R x:W,.54,.5,.25 x:N,.54,.5,.125',
    NP: 'f:W p:B,.33,.02,1.12,.56,.72,.56,1.12,.98,.33,.98 p:R,.37,.09,1.0,.52,.62,.52,1.02,.94,.37,.94 c:W,.55,.36,.1,.05,1,-.25 s:W,.55,.36,.06,12,.6 s:W,.55,.74,.11,12,.6',
    NZ: 'f:N i:UNION,.75,.5 s:W,1.125,.2,.08 s:R,1.125,.2,.055 s:W,1.125,.82,.09 s:R,1.125,.82,.065 s:W,.95,.45,.08 s:R,.95,.45,.055 s:W,1.29,.4,.07 s:R,1.29,.4,.045',
    OM: 'h:WRG b:R,0,0,.4,1 X:R,0 p:W,.12,.14,.15,.11,.29,.28,.26,.31 p:W,.28,.14,.25,.11,.11,.28,.14,.31',
    PA: 'f:W b:R,.75,0,.75,.5 b:B,0,.5,.75,.5 s:B,.375,.25,.14 s:R,1.125,.75,.14',
    PE: 'v:RWR',
    PG: 'f:K p:R,0,0,1.5,0,1.5,1 s:W,.35,.45,.05 s:W,.35,.88,.07 s:W,.2,.64,.07 s:W,.5,.62,.07 s:W,.42,.72,.035 p:Y,.85,.3,1.05,.3,1.2,.16,1.2,.36,1.32,.48,1.12,.44,1,.52,1.02,.4',
    PH: 'h:BR t:W,.87 s:Y,.29,.5,.17,8,.55 s:Y,.07,.13,.05 s:Y,.07,.87,.05 s:Y,.73,.5,.05',
    PK: 'f:D b:W,0,0,.37,1 c:W,.92,.52,.25,.08,.88,-.1 s:W,1.04,.38,.1',
    PL: 'h:WR',
    PR: 'n:RW,5 t:B,.87 s:W,.29,.5,.15',
    PS: 'h:KWG t:R,.5',
    PT: 'f:R b:G,0,0,.6,1 o:Y,.6,.5,.19,.05 b:R,.5,.38,.2,.24 b:W,.54,.42,.12,.16 b:B,.58,.46,.04,.07',
    PY: 'h:RWB o:G,.75,.5,.1,.025 s:Y,.75,.5,.05',
    QA: 'f:M z:W,.48,9',
    RO: 'v:BYR',
    RS: 'h:RBW p:R,.38,.24,.64,.24,.64,.56,.51,.72,.38,.56 i:EAGLE,W,.51,.46,.14 b:Y,.43,.15,.16,.08',
    RU: 'h:WBR',
    RW: 'h:SYG/2,1,1 s:Y,1.2,.24,.17,24,.6',
    SA: 'f:#0b6b3a b:W,.38,.3,.74,.05 b:W,.42,.4,.16,.1 b:W,.63,.38,.2,.13 b:W,.88,.4,.2,.1 b:W,.46,.24,.05,.2 b:W,.76,.22,.05,.2 b:W,1,.24,.05,.2 b:W,.42,.64,.66,.03 b:W,.98,.6,.03,.1',
    SD: 'h:RWK t:G,.5',
    SE: 'f:#1a62a8 x:Y,.54,.5,.18',
    SG: 'h:RW c:W,.3,.25,.18,.07,.98 r:W,.46,.25,.09,.04,5',
    SI: 'h:WBR p:B,.3,.18,.52,.18,.52,.4,.41,.52,.3,.4 p:W,.32,.42,.41,.28,.5,.42,.41,.5',
    SK: 'h:WBR p:W,.27,.2,.69,.2,.69,.56,.48,.82,.27,.56 p:R,.3,.23,.66,.23,.66,.55,.48,.78,.3,.55 b:W,.46,.28,.04,.34 b:W,.4,.35,.16,.04 b:W,.37,.45,.22,.04 a:B,.48,.76,.14,.07,.55,.95',
    SL: 'h:GWB',
    SN: 'v:GYR s:G,.75,.5,.15',
    SO: 'f:S s:W,.75,.5,.24',
    SOL: 'h:GWR s:K,.75,.52,.15 b:W,.42,.13,.66,.05 b:W,.55,.09,.05,.13 b:W,.85,.09,.05,.13',
    SR: 'h:GWRWG/2,1,4,1,2 s:Y,.75,.5,.19',
    SS: 'h:KWRWG/6,1,6,1,6 t:B,.75 s:Y,.25,.5,.15',
    SV: 'h:#1c4bb0,W,#1c4bb0 o:G,.75,.5,.11,.025 p:Y,.75,.42,.82,.55,.68,.55',
    SY: 'h:GWK s:R,.45,.5,.11 s:R,.75,.5,.11 s:R,1.05,.5,.11',
    SZ: 'h:BYMYB/3,1,8,1,3 b:L,.3,.38,.9,.02 b:L,.3,.6,.9,.02 e:K,.7,.5,.2,.18 p:W,.7,.32,.76,.33,.9,.5,.76,.67,.7,.68',
    TD: 'v:NYR',
    TG: 'n:GY,5 b:R,0,0,.6,.6 s:W,.3,.31,.2',
    TH: 'h:RWBWR/1,1,2,1,1',
    TJ: 'h:RWG/2,3,2 p:Y,.65,.62,.62,.48,.69,.54,.75,.44,.81,.54,.88,.48,.85,.62 a:Y,.75,.52,.18,.03,.6,.9',
    TL: 'f:R t:Y,.75 t:K,.5 s:W,.17,.5,.14,5,.38,.05',
    TM: 'f:#0f8a5a b:M,.18,0,.3,1 d:O,.33,.12,.08 d:O,.33,.31,.08 d:O,.33,.5,.08 d:O,.33,.69,.08 d:O,.33,.88,.08 c:W,.76,.24,.14,.05,.95 r:W,.92,.24,.09,.035,5',
    TN: 'f:R d:W,.75,.5,.26 c:R,.75,.5,.19,.05,.8 s:R,.82,.5,.11',
    TR: 'f:R c:W,.54,.5,.25,.06,.8 s:W,.8,.5,.13,5,.38,-.05',
    TW: 'f:R b:N,0,0,.75,.5 s:W,.375,.25,.19,12,.6 o:N,.375,.25,.11,.015',
    TZ: 'f:Y p:G,0,0,1.1,0,0,.73 p:T,1.5,.27,1.5,1,.4,1 p:K,0,.86,1.29,0,1.5,0,1.5,.14,.21,1,0,1',
    UA: 'h:#1f62c4,Y',
    UG: 'n:KYR,6 d:W,.75,.5,.17 p:K,.72,.38,.8,.36,.78,.46,.86,.52,.8,.62,.7,.6,.68,.5,.74,.46 d:R,.76,.4,.025',
    US: 'n:RW,13 b:N,0,0,.68,.538 i:STARS,.68,.538',
    UY: 'n:WB,9 b:W,0,0,.555,.555 s:#e8b21a,.27,.28,.19,16,.6 d:#e8b21a,.27,.28,.1',
    UZ: 'h:TWG b:R,0,.32,1.5,.025 b:R,0,.655,1.5,.025 c:W,.22,.16,.11,.045,.95 s:W,.4,.24,.03 s:W,.5,.24,.03 s:W,.6,.24,.03 s:W,.5,.16,.03 s:W,.6,.16,.03 s:W,.6,.08,.03',
    VE: 'h:YBR s:W,.5,.6,.035 s:W,.55,.5,.035 s:W,.62,.43,.035 s:W,.71,.39,.035 s:W,.79,.39,.035 s:W,.88,.43,.035 s:W,.95,.5,.035 s:W,1,.6,.035',
    VN: 'f:R s:Y,.75,.52,.3',
    XK: 'f:#24519e p:#d2a63c,.6,.52,.72,.44,.76,.34,.88,.46,.97,.56,.86,.64,.8,.78,.7,.7 s:W,.45,.26,.05 s:W,.56,.21,.05 s:W,.69,.18,.05 s:W,.82,.18,.05 s:W,.95,.21,.05 s:W,1.06,.26,.05',
    YE: 'h:RWK',
    ZA: 'h:RB p:W,0,0,.22,0,.72,.333,1.5,.333,1.5,.667,.72,.667,.22,1,0,1 p:G,0,0,.1,0,.68,.4,1.5,.4,1.5,.6,.68,.6,.1,1,0,1 p:Y,0,.13,.55,.5,0,.87 p:K,0,.2,.45,.5,0,.8',
    ZM: 'f:G b:R,1,.38,.167,.62 b:K,1.167,.38,.167,.62 b:O,1.333,.38,.167,.62 p:O,1.02,.2,1.16,.17,1.25,.22,1.34,.17,1.48,.2,1.32,.27,1.25,.33,1.18,.27',
    ZW: 'n:GYRKRYG,7 p:K,0,0,.8,.5,0,1 p:W,0,.03,.75,.5,0,.97 s:R,.25,.5,.2 p:#e0b030,.19,.6,.22,.42,.27,.36,.29,.44,.33,.6',
  };
  const TAU = Math.PI * 2,
    ink = c => INK[c] || c,
    /* "RWB", "3" of them, or "#abc123,K,W" */
    inks = s => (s.includes('#') || s.includes(',') ? s.split(',') : [...s]).map(ink);

  function star(g, x, y, r, n = 5, k = 0.38, turn = 0) {
    g.beginPath();
    for (let i = 0; i < 2 * n; i++) {
      const a = -TAU / 4 + (i / (2 * n) + turn) * TAU,
        q = i % 2 ? r * k : r;
      g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a));
    }
    g.closePath();
  }
  const poly = (g, l, x = 0, y = 0, k = 1) => {
    g.beginPath();
    for (let i = 0; i < l.length; i += 2) g.lineTo(x + l[i] * k, y + l[i + 1] * k);
    g.closePath();
  };
  /* half an outline, mirrored */
  const twin = l => {
    const r = [];
    for (let i = l.length - 2; i >= 0; i -= 2) r.push(-l[i], l[i + 1]);
    return l.concat(r);
  };
  // prettier-ignore
  const EAGLE = twin([0, -.55, .1, -.8, .3, -.95, .52, -.72, .3, -.72, .24, -.5, .5, -.55, .95, -.78, .86, -.45, .98, -.35, .84, -.15, .94, 0, .74, .1, .8, .28, .55, .28, .3, .18, .34, .42, .52, .56, .26, .58, .2, .78, 0, 1]),
    // prettier-ignore
    LEAF = twin([0, -1, .18, -.66, .36, -.76, .28, -.28, .5, -.5, .56, -.36, .86, -.42, .74, -.12, .88, -.02, .46, .34, .5, .5, .05, .44, .06, .98]);
  const CALL = {
    /* the Union Jack w × h from the top corner */
    UNION(g, w, h) {
      w = +w;
      h = +h;
      g.save();
      g.beginPath();
      g.rect(0, 0, w, h);
      g.clip();
      g.fillStyle = INK.N;
      g.fillRect(0, 0, w, h);
      const line = (col, k, x0, y0, x1, y1) => {
        g.strokeStyle = col;
        g.lineWidth = h * k;
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
      };
      for (const [col, k] of [
        [INK.W, 0.2],
        [INK.R, 0.07],
      ]) {
        line(col, k, 0, 0, w, h);
        line(col, k, 0, h, w, 0);
      }
      for (const [col, k] of [
        [INK.W, 0.34],
        [INK.R, 0.2],
      ]) {
        line(col, k, 0, h / 2, w, h / 2);
        line(col, k, w / 2, 0, w / 2, h);
      }
      g.restore();
    },
    STARS(g, w, h) {
      g.fillStyle = INK.W;
      for (let j = 0; j < 9; j++)
        for (let i = 0; i < (j % 2 ? 5 : 6); i++) {
          star(g, ((i + (j % 2 ? 1 : 0.5)) * w) / 6, ((j + 0.75) * h) / 9.5, 0.022);
          g.fill();
        }
    },
    YIN(g, x, y, r) {
      [x, y, r] = [+x, +y, +r];
      g.save();
      g.translate(x, y);
      g.rotate(0.59);
      const half = (col, a, b) => {
          g.fillStyle = col;
          g.beginPath();
          g.arc(0, 0, r, a, b);
          g.fill();
        },
        dot = (col, dx) => {
          g.fillStyle = col;
          g.beginPath();
          g.arc(dx, 0, r / 2, 0, TAU);
          g.fill();
        };
      half(INK.R, Math.PI, TAU);
      half(INK.B, 0, Math.PI);
      dot(INK.R, -r / 2);
      dot(INK.B, r / 2);
      g.restore();
      // the four trigrams, by their bars
      g.fillStyle = INK.K;
      for (const [sx, sy, broken] of [
        [-1, -1, 0],
        [1, 1, 7],
        [1, -1, 5],
        [-1, 1, 2],
      ]) {
        g.save();
        g.translate(x + sx * 0.44, y + sy * 0.29);
        g.rotate(sx * sy * -0.98);
        for (let i = 0; i < 3; i++) {
          const v = -0.075 + i * 0.055;
          if ((broken >> i) & 1) {
            g.fillRect(-0.12, v, 0.11, 0.036);
            g.fillRect(0.01, v, 0.11, 0.036);
          } else g.fillRect(-0.12, v, 0.24, 0.036);
        }
        g.restore();
      }
    },
    EAGLE(g, c, x, y, k) {
      g.fillStyle = ink(c);
      poly(g, EAGLE, +x, +y, +k);
      g.fill();
    },
    LEAF(g, c, x, y, k) {
      g.fillStyle = ink(c);
      poly(g, LEAF, +x, +y, +k);
      g.fill();
    },
    DAVID(g, c, x, y, r) {
      g.strokeStyle = ink(c);
      g.lineWidth = 0.035;
      for (const t of [0, 0.5]) {
        star(g, +x, +y, +r, 3, 0.5, t);
        g.stroke();
      }
    },
    /* eight rays from (x, y) out over the field, wider the further */
    RAYS(g, c, x, y) {
      g.fillStyle = ink(c);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU,
          w = i % 2 ? 0.07 : 0.11;
        poly(
          g,
          [
            x,
            y,
            +x + 2 * Math.cos(a - w),
            +y + 2 * Math.sin(a - w),
            +x + 2 * Math.cos(a + w),
            +y + 2 * Math.sin(a + w),
          ].map(Number)
        );
        g.fill();
      }
    },
  };
  /* one command */
  function draw(g, cmd) {
    const op = cmd[0],
      arg = cmd.slice(2),
      a = arg.split(','),
      n = a.slice(1).map(Number);
    if (op === 'h' || op === 'v' || op === 'n') {
      let cols, ws;
      if (op === 'n') {
        const c = inks(a[0]);
        cols = Array.from({ length: n[0] }, (_, i) => c[i % c.length]);
      } else {
        const [c, w] = arg.split('/');
        cols = inks(c);
        if (w) ws = w.split(',').map(Number);
      }
      const sum = ws ? ws.reduce((p, q) => p + q, 0) : cols.length;
      let p = 0;
      cols.forEach((c, i) => {
        const s = (ws ? ws[i] : 1) / sum;
        g.fillStyle = c;
        // (each to the end of the field, the next one over it: no seam)
        if (op === 'v') g.fillRect(p * 1.5, 0, 1.5 - p * 1.5, 1);
        else g.fillRect(0, p, 1.5, 1 - p);
        p += s;
      });
      return;
    }
    if (op === 'i') return CALL[a[0]](g, ...a.slice(1));
    g.fillStyle = g.strokeStyle = ink(a[0]);
    if (op === 'f') g.fillRect(0, 0, 1.5, 1);
    else if (op === 'b') g.fillRect(...n);
    else if (op === 't') (poly(g, [0, 0, n[0], 0.5, 0, 1]), g.fill());
    else if (op === 'p') (poly(g, n), g.fill());
    else if (op === 'd') (g.beginPath(), g.arc(n[0], n[1], n[2], 0, TAU), g.fill());
    else if (op === 'e') (g.beginPath(), g.ellipse(n[0], n[1], n[2], n[3], 0, 0, TAU), g.fill());
    else if (op === 'o') ((g.lineWidth = n[3]), g.beginPath(), g.arc(n[0], n[1], n[2], 0, TAU), g.stroke());
    else if (op === 'a')
      ((g.lineWidth = n[3]), g.beginPath(), g.arc(n[0], n[1], n[2], n[4] * TAU, n[5] * TAU), g.stroke());
    else if (op === 's') (star(g, ...n), g.fill());
    else if (op === 'S') ((g.lineWidth = n[3]), star(g, n[0], n[1], n[2]), g.stroke());
    else if (op === 'r')
      for (let i = 0; i < n[4]; i++) {
        const t = -TAU / 4 + (i / n[4]) * TAU,
          x = n[0] + n[2] * Math.cos(t),
          y = n[1] + n[2] * Math.sin(t);
        if (n[3] > 0) star(g, x, y, n[3]);
        else (g.beginPath(), g.arc(x, y, -n[3], 0, TAU));
        g.fill();
      }
    else if (op === 'x') (g.fillRect(n[0] - n[2] / 2, 0, n[2], 1), g.fillRect(0, n[1] - n[2] / 2, 1.5, n[2]));
    else if (op === 'k')
      (g.fillRect(n[0] - n[3] / 2, n[1] - n[2], n[3], 2 * n[2]),
        g.fillRect(n[0] - n[2], n[1] - n[3] / 2, 2 * n[2], n[3]));
    else if (op === 'X') {
      if (!(n[0] > 0)) return;
      g.lineWidth = n[0];
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(1.5, 1);
      g.moveTo(0, 1);
      g.lineTo(1.5, 0);
      g.stroke();
    } else if (op === 'c') {
      // the outer circle's arc outside the hollow, back along the hollow's
      const [x, y, r, dx, k, turn = 0] = n,
        q = r * k,
        m = (dx * dx + r * r - q * q) / (2 * dx),
        h = Math.sqrt(Math.max(0, r * r - m * m)),
        A = Math.atan2(h, m),
        B = Math.atan2(h, m - dx);
      g.save();
      g.translate(x, y);
      g.rotate(turn * TAU);
      g.beginPath();
      g.arc(0, 0, r, A, TAU - A);
      g.arc(dx, 0, q, TAU - B, B, true);
      g.closePath();
      g.fill();
      g.restore();
    } else if (op === 'z') {
      const [w, k] = n,
        l = [0, 0, w - 0.08, 0];
      for (let i = 0; i < k; i++) l.push(w + 0.08, (i + 0.5) / k, w - 0.08, (i + 1) / k);
      poly(g, [...l, 0, 1]);
      g.fill();
    } else if (op === 'q') {
      const [x, y, s, k] = a.slice(2).map(Number);
      for (let i = 0; i < k * k; i++) {
        g.fillStyle = ink(a[i % 2]);
        g.fillRect(x + ((i % k) * s) / k, y + (Math.floor(i / k) * s) / k, s / k + 0.002, s / k + 0.002);
      }
    }
  }
  /* the flag of a country (ISO code) at x, y, w × h; one we have none of: plain grey */
  function paint(g, iso, x, y, w, h) {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    g.scale(w / 1.5, h);
    for (const c of (SPEC[iso] || 'f:#8a9096').split(' ')) {
      g.save();
      draw(g, c);
      g.restore();
    }
    g.restore();
  }
  /* its first three colours, as numbers (two of them, or one, again and with white) */
  function trio(iso) {
    const out = iso === 'GB' ? [INK.N, INK.W, INK.R] : [];
    for (const c of (SPEC[iso] || 'f:#8a9096').split(' ')) {
      if (!'hvnftbdxX'.includes(c[0]) || c.startsWith('X:R,0')) continue;
      const a = c.slice(2);
      for (const q of c[0] === 'h' || c[0] === 'v' ? inks(a.split('/')[0]) : inks(a.split(',')[0]))
        if (!out.includes(q)) out.push(q);
    }
    if (out.length === 1) out.push(out[0] === INK.W ? INK.R : INK.W);
    if (out.length === 2) out.push(out[0]);
    return out.slice(0, 3).map(c => parseInt(c.slice(1), 16));
  }
  return { SPEC, paint, trio };
})();
