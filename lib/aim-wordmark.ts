/**
 * The header wordmark: AIM in Proza Libre Bold (AIM Visual Style Guide 01).
 * A is Appetites, I is Intrinsic Motivation, M is Mimetic Desire.
 * Favicons are built from these paths so the letterforms cannot drift from the header.
 */
export class AimWordmark {
  static readonly frame = { x: 0, y: 0, width: 4148, height: 1465 }

  static readonly viewBox = '0 0 4148 1465'

  static readonly letters = {
    appetites:
      'M888 1126L390 1126L295 1465L0 1465L466 0L892 0L1357 1465L984 1465ZM833 923L698 441L648 221L628 221L579 441L444 923Z',
    intrinsic: 'M1962 1465L1609 1465L1609 0L1962 0Z',
    mimetic:
      'M2312 1465L2428 0L2927 0L3145 761L3202 1033L3222 1033L3284 761L3501 0L4032 0L4148 1465L3767 1465L3719 479L3717 215L3693 215L3631 471L3351 1436L3028 1436L2746 473L2682 215L2659 215L2657 477L2611 1465Z'
  } as const
}
