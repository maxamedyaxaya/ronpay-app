import * as mockAuthImpl from './mock/auth';
import * as mockImpl from './mock/server';
import * as real from './real';

/**
 * The one place screens get data from (through the hooks in ./hooks).
 * EXPO_PUBLIC_USE_MOCKS=true → the pretend server in ./mock (no backend needed).
 * Otherwise the real RoomPay API at EXPO_PUBLIC_API_URL (./real, same shapes: ./types).
 */
export const usingRealApi = process.env.EXPO_PUBLIC_USE_MOCKS !== 'true';
const mock = usingRealApi ? real : mockImpl;
const mockAuth = usingRealApi ? real : mockAuthImpl;

export const api = {
  getConfig: mock.getConfig,
  getProfile: mock.getProfile,
  getHome: mock.getHome,
  getWallet: mock.getWallet,
  getTransaction: mock.getTransaction,
  getPackages: mock.getPackages,
  getPackage: mock.getPackage,
  getDaily: mock.getDaily,
  getTeam: mock.getTeam,
  getLeaderboard: mock.getLeaderboard,
  getNotifications: mock.getNotifications,
  markNotificationRead: mock.markNotificationRead,
  markAllNotificationsRead: mock.markAllNotificationsRead,
  buyPackage: mock.buyPackage,
  submitDeposit: mock.submitDeposit,
  requestWithdrawal: mock.requestWithdrawal,
  claimDaily: mock.claimDaily,
  updateProfile: mock.updateProfile,
  setWithdrawNumber: mock.setWithdrawNumber,
  setPin: mock.setPin,
  reportProblem: mock.reportProblem,
  /** Development only: plays the admin on a pending deposit or withdrawal (see the receipt screen). */
  devAdminAction: mock.devAdminAction,
};

/** Accounts and sessions (CLAUDE.md §4.1). */
export const authApi = {
  /** Tells the API which saved session to use for every call. */
  setSession: mockAuth.setActiveSession,
  checkSession: mockAuth.checkSession,
  getInviter: mockAuth.getInviter,
  signUp: mockAuth.signUp,
  logIn: mockAuth.logIn,
  logOut: mockAuth.logOut,
  logOutAll: mockAuth.logOutAll,
  requestPasswordReset: mockAuth.requestPasswordReset,
  resetPassword: mockAuth.resetPassword,
  sendEmailCode: mockAuth.sendEmailCode,
  confirmEmail: mockAuth.confirmEmail,
  getMyInviteCode: mockAuth.getMyInviteCode,
  /** Who owns a code typed at checkout (and their free slots for that tier). */
  getCodeOwner: mockAuth.getCodeOwner,
  /** Forgot PIN: set a new one with the account password. */
  resetPin: mockAuth.resetPin,
  /** Development only: last code the pretend server sent (null in release builds). */
  devGetCode: mockAuth.devGetCode,
};

export * from './errors';
export type * from './types';
