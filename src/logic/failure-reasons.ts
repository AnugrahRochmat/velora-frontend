/** Why a file is not imported, word for word from the Requirement's table. */
import type { FailureReason } from '../contract';

const REASONS: Record<FailureReason, string> = {
  not_fit: 'This isn’t a .fit file. Velora only reads .fit files.',
  cut_short:
    'The file is cut short, probably because the computer was unplugged while copying. Copy it again and retry.',
  unreadable: 'Velora can’t read this file. It may be damaged. Copy it again and retry.',
  no_ride: 'This file has no ride in it.',
  not_a_ride: 'This isn’t a bike ride. Velora only keeps rides.',
  unreachable: 'Velora couldn’t reach this file. Plug the computer back in and retry.',
  not_saved: 'Velora couldn’t save this ride. Check that the disk has space and retry.',
};

export const failureReason = (reason: FailureReason) => REASONS[reason];
