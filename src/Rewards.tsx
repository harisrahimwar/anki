import { useEffect, useState, type ReactNode } from "react";
import { useOutletContext } from "react-router";
import type { AppOutletContext } from "./App";
import {
  Badge,
  Button3D,
  EmptyCard,
  PageHeader,
  Sheet,
  TabBar,
  TabsPrimary,
  Toast,
} from "./components";
import { Icon } from "./icons";
import { findVoucher, VOUCHERS, type Voucher } from "./lib/rewards";

// Rewards page ("/rewards"): a SIMULATED rewards shop, following the kit's
// Rewards screen (Q-60) and reward sheet (Q-61).
//   Shop        - every voucher, with its price in Spark Points
//   My vouchers - the ones bought this session
// Purchases only live in App's memory (nothing goes to Supabase), so they're
// gone when the app is reopened.

type View = "shop" | "mine";
// Which voucher sheet is open, and from which list
type OpenSheet = { view: View; voucherId: string } | null;
type ToastState = { kind: "success" | "error"; text: string } | null;

const TOAST_MS = 2500; // how long a toast stays up

function Rewards() {
  const { player, vouchers, onBuyVoucher } = useOutletContext<AppOutletContext>();
  const [view, setView] = useState<View>("shop");
  const [open, setOpen] = useState<OpenSheet>(null);
  const [toast, setToast] = useState<ToastState>(null);

  // Registered players can buy; guests have no saved points
  const user = player.state === "registered" ? player.user : null;
  const points = user?.points ?? 0; // already minus this session's spending
  const ownedIds = new Set(vouchers.map((owned) => owned.voucherId));

  // Hide the toast after a moment. A newer toast restarts the timer.
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  // "Exchange" in the shop sheet. App checks the rules (enough points,
  // not bought already, registered) and throws with a message if not.
  function buy(voucher: Voucher) {
    try {
      onBuyVoucher(voucher.id);
      setOpen(null);
      setToast({ kind: "success", text: `${voucher.brand} voucher added to My vouchers` });
    } catch (error) {
      setToast({
        kind: "error",
        text: error instanceof Error ? error.message : "Couldn't exchange your points.",
      });
    }
  }

  // "Claim now" on a bought voucher. It's a simulation, so it never works.
  function claim() {
    setToast({ kind: "error", text: "Nope you cant haha" });
  }

  const openVoucher = open ? findVoucher(open.voucherId) : undefined;

  return (
    <div className="screen">
      <div className="screen__scroll">
        <PageHeader title="Rewards" />

        <div className="page-body page-body--g16 page-body--tabbed">
          {/* Summary card: the player's spendable points and voucher count */}
          <div className="rewards-summary">
            <span className="rewards-summary__icon">
              <Icon name="gift" size={24} />
            </span>
            <span className="rewards-summary__text">
              <span className="t-h5">{user ? `${points} Spark Points` : "Playing as a guest"}</span>
              <span className="t-sm-r">
                {user
                  ? `${vouchers.length} voucher${vouchers.length === 1 ? "" : "s"} collected`
                  : "Open the quiz in the CelcomDigi app to collect vouchers"}
              </span>
            </span>
          </div>

          <TabsPrimary
            items={[
              { value: "shop", label: "Shop" },
              { value: "mine", label: `My vouchers (${vouchers.length})` },
            ]}
            value={view}
            onChange={setView}
          />

          {view === "shop" && (
            <>
              <p className="t-sm-r c-secondary">
                Exchange your Spark Points for vouchers. You can get each voucher once.
              </p>
              <div className="reward-group">
                {VOUCHERS.map((voucher) => {
                  const owned = ownedIds.has(voucher.id);
                  return (
                    <RewardRow
                      key={voucher.id}
                      voucher={voucher}
                      subtitle={voucher.title}
                      badge={
                        owned ? (
                          <Badge kind="success">Owned</Badge>
                        ) : (
                          // Blue when they can afford it, grey when not yet
                          <Badge kind={user && points >= voucher.cost ? "primary" : "gray"}>
                            {voucher.cost} pts
                          </Badge>
                        )
                      }
                      onOpen={() => setOpen({ view: "shop", voucherId: voucher.id })}
                    />
                  );
                })}
              </div>
            </>
          )}

          {view === "mine" &&
            (vouchers.length === 0 ? (
              <EmptyCard
                icon="gift"
                title="No vouchers yet"
                text="Exchange your Spark Points in the shop to get one."
                actionLabel="Go to shop"
                onAction={() => setView("shop")}
              />
            ) : (
              <div className="reward-group">
                {vouchers.map((owned) => {
                  const voucher = findVoucher(owned.voucherId);
                  if (!voucher) return null;
                  return (
                    <RewardRow
                      key={owned.voucherId}
                      voucher={voucher}
                      subtitle={`${voucher.title} · bought ${formatTime(owned.purchasedAt)}`}
                      badge={<Badge kind="success">Ready to use</Badge>}
                      onOpen={() => setOpen({ view: "mine", voucherId: voucher.id })}
                    />
                  );
                })}
              </div>
            ))}

          <p className="t-xs-r c-tertiary">
            This rewards shop is a simulation. Vouchers are cleared when you close the app.
          </p>
        </div>
      </div>

      <TabBar active="rewards" />

      {/* Voucher sheet (the kit's reward detail sheet) */}
      {open && openVoucher && (
        <Sheet title="Voucher" onClose={() => setOpen(null)}>
          <div className="reward-detail">
            <span className="reward-detail__tile">
              <Icon name={openVoucher.icon} size={40} />
            </span>
            <h3 className="t-h4">{openVoucher.brand}</h3>
            <p className="t-base-b">{openVoucher.title}</p>
            {open.view === "mine" ? (
              <Badge kind="success">Ready to use</Badge>
            ) : (
              <Badge kind={ownedIds.has(openVoucher.id) ? "success" : "primary"}>
                {ownedIds.has(openVoucher.id) ? "Owned" : `${openVoucher.cost} pts`}
              </Badge>
            )}
            <div className="reward-detail__box">
              <div>
                <span className="t-xs-b">Details</span>
                <span className="t-sm-r">{openVoucher.detail}</span>
              </div>
              {open.view === "shop" ? (
                <div>
                  <span className="t-xs-b">Cost</span>
                  <span className="t-sm-r">
                    {openVoucher.cost} Spark Points{user ? ` · you have ${points}` : ""}
                  </span>
                </div>
              ) : (
                <div>
                  <span className="t-xs-b">Bought</span>
                  <span className="t-sm-r">
                    {formatTime(
                      vouchers.find((owned) => owned.voucherId === openVoucher.id)?.purchasedAt ?? "",
                    )}{" "}
                    today, with Spark Points
                  </span>
                </div>
              )}
            </div>

            {open.view === "mine" ? (
              <Button3D variant="primary" onClick={claim}>
                Claim now
              </Button3D>
            ) : (
              <ShopButton
                voucher={openVoucher}
                owned={ownedIds.has(openVoucher.id)}
                isGuest={!user}
                points={points}
                onBuy={() => buy(openVoucher)}
              />
            )}
            <Button3D variant="secondary" onClick={() => setOpen(null)}>
              Close
            </Button3D>
          </div>
        </Sheet>
      )}

      {/* The toast moves to the top while a sheet covers the bottom */}
      {toast && (
        <Toast kind={toast.kind} top={open !== null}>
          {toast.text}
        </Toast>
      )}
    </div>
  );
}

// DQ/RewardRow: icon tile, brand, subtitle, badge and a chevron. Opens the sheet.
function RewardRow({
  voucher,
  subtitle,
  badge,
  onOpen,
}: {
  voucher: Voucher;
  subtitle: string;
  badge: ReactNode;
  onOpen: () => void;
}) {
  return (
    <button type="button" className="reward-row reward-row--active dq-press" onClick={onOpen}>
      <span className="reward-row__tile">
        <Icon name={voucher.icon} size={24} />
      </span>
      <span className="reward-row__text">
        <span className="reward-row__title t-base-b">{voucher.brand}</span>
        <span className="t-xs-r c-secondary">{subtitle}</span>
        {badge}
      </span>
      <span className="reward-row__chev">
        <Icon name="chevron-right" size={20} />
      </span>
    </button>
  );
}

// The main button in the shop sheet. It's only pressable when the player can
// actually buy; otherwise it says why not.
function ShopButton({
  voucher,
  owned,
  isGuest,
  points,
  onBuy,
}: {
  voucher: Voucher;
  owned: boolean;
  isGuest: boolean;
  points: number;
  onBuy: () => void;
}) {
  if (owned) return <Button3D disabled>Already in My vouchers</Button3D>;
  if (isGuest) return <Button3D disabled>Guests can't exchange points</Button3D>;
  if (points < voucher.cost) {
    return <Button3D disabled>Need {voucher.cost - points} more points</Button3D>;
  }
  return (
    <Button3D variant="yellow" onClick={onBuy}>
      Exchange for {voucher.cost} pts
    </Button3D>
  );
}

// "14:05" from an ISO date-time
function formatTime(iso: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export default Rewards;
