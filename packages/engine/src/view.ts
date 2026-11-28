// viewFor: thứ duy nhất client và bot được nhận. Ẩn giá đấu úp của người khác và trạng thái RNG.
import type { AuctionView, GameState, PlayerId, PlayerView } from './types';

export function viewFor(s: GameState, viewerId: PlayerId | 'spectator'): PlayerView {
  const { rng: _rng, riggedDice: _rigged, seed: _seed, auction, ...rest } = s;
  let auctionView: AuctionView | null = null;
  if (auction) {
    const bids: Record<PlayerId, number> = {};
    if (viewerId !== 'spectator' && viewerId in auction.bids)
      bids[viewerId] = auction.bids[viewerId]!;
    auctionView = { ...auction, bids, submitted: Object.keys(auction.bids) };
  }
  return { ...rest, viewerId, auction: auctionView };
}
