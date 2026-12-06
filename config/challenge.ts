export type ChallengeConfig = {
  PLAYER_A: string
  PLAYER_B: string
  START_DATE: string
  END_DATE: string
  DAILY_GOAL: number
  DAILY_CAP: number
  POINTS_FOR_GOAL: number
  POINTS_FOR_DAY_WIN: number
}

export const challengeConfig: ChallengeConfig = {
  PLAYER_A: "jhamez-cloud",
  PLAYER_B: "Fausty099",
  START_DATE: "2026-12-06",
  END_DATE: "2027-12-31",
  DAILY_GOAL: 1,
  DAILY_CAP: 15,
  POINTS_FOR_GOAL: 1,
  POINTS_FOR_DAY_WIN: 1,
}
