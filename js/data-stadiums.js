import { STADIUMS_MORE } from './data-stadiums-more.js';

/* Stades et capacités réelles — relevés 2026-2027.
   Clé = nom du club tel qu'utilisé dans data-clubs-real.js. */

export const STADIUMS = {
  /* ── Angleterre · Premier League ── */
  'Manchester United': ['Old Trafford', 74158],
  'Tottenham Hotspur': ['Tottenham Hotspur Stadium', 62850],
  'Liverpool': ['Anfield', 61276],
  'Manchester City': ['Etihad Stadium', 61038],
  'Arsenal': ['Emirates Stadium', 60704],
  'Everton': ['Hill Dickinson Stadium', 52769],
  'Newcastle United': ["St James' Park", 52729],
  'Sunderland': ['Stadium of Light', 48095],
  'Chelsea': ['Stamford Bridge', 40044],
  'Leeds United': ['Elland Road', 37633],
  'Aston Villa': ['Villa Park', 36887],
  'Coventry City': ['Coventry Building Society Arena', 32609],
  'Brighton & Hove Albion': ['Amex Stadium', 32176],
  'Nottingham Forest': ['City Ground', 31212],
  'Ipswich Town': ['Portman Road', 30056],
  'Fulham': ['Craven Cottage', 28107],
  'Crystal Palace': ['Selhurst Park', 25194],
  'Hull City': ['MKM Stadium', 24983],
  'Brentford': ['Gtech Community Stadium', 17250],
  'AFC Bournemouth': ['Vitality Stadium', 12357],

  /* ── Angleterre · Championship ── */
  'Birmingham City': ["St Andrew's", 29409],
  'Blackburn Rovers': ['Ewood Park', 31367],
  'Bolton Wanderers': ['Toughsheet Community Stadium', 28723],
  'Bristol City': ['Ashton Gate', 26462],
  'Burnley': ['Turf Moor', 21990],
  'Cardiff City': ['Cardiff City Stadium', 33280],
  'Charlton Athletic': ['The Valley', 27111],
  'Derby County': ['Pride Park Stadium', 33597],
  'Lincoln City': ['LNER Stadium', 11400],
  'Middlesbrough': ['Riverside Stadium', 34742],
  'Millwall': ['The Den', 20146],
  'Norwich City': ['Carrow Road', 27359],
  'Portsmouth': ['Fratton Park', 20867],
  'Preston North End': ['Deepdale', 23408],
  'Queens Park Rangers': ['Loftus Road', 18439],
  'Sheffield United': ['Bramall Lane', 32050],
  'Southampton': ["St Mary's Stadium", 32384],
  'Stoke City': ['bet365 Stadium', 30089],
  'Swansea City': ['Swansea.com Stadium', 21088],
  'Watford': ['Vicarage Road', 22200],
  'West Bromwich Albion': ['The Hawthorns', 26850],
  'West Ham United': ['London Stadium', 62500],
  'Wolverhampton Wanderers': ['Molineux', 31750],
  'Wrexham': ['Racecourse Ground', 10771]
};

export function stadiumFor(clubName) {
  return STADIUMS[clubName] || STADIUMS_MORE[clubName] || null;
}
