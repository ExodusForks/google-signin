import { GoogleSignin } from '../signIn/GoogleSignin';
import { NativeModule } from '../spec/NativeGoogleSignin';
import { statusCodes } from '../errors/errorCodes';

jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));
jest.mock('../spec/NativeGoogleSignin', () => ({
  NativeModule: {
    getConstants: () => ({ SIGN_IN_REQUIRED: '4' }),
    getTokens: jest.fn().mockResolvedValue({ accessToken: 'interactive' }),
    getTokensSilently: jest.fn(),
  },
}));

const getTokensSilently = jest.mocked(NativeModule.getTokensSilently);

beforeEach(() => {
  jest.clearAllMocks();
});

it('returns only the tokens when recovery is disabled', async () => {
  const tokens = { accessToken: 'silent', idToken: 'mock' };
  const user = { ...tokens, scopes: [] };
  getTokensSilently.mockResolvedValueOnce(user);
  await expect(GoogleSignin.getTokens({ recover: false })).resolves.toEqual(
    tokens,
  );
});

it('propagates a silent failure without attempting interactive recovery', async () => {
  const error = { code: statusCodes.SIGN_IN_REQUIRED };
  getTokensSilently.mockRejectedValueOnce(error);
  await expect(GoogleSignin.getTokens({ recover: false })).rejects.toBe(error);
  expect(NativeModule.getTokens).not.toHaveBeenCalled();
});

it('never opens recovery on a native build without silent token support', async () => {
  await jest.isolateModulesAsync(async () => {
    const {
      NativeModule: legacyModule,
    } = require('../spec/NativeGoogleSignin');
    delete legacyModule.getTokensSilently;
    const { GoogleSignin: legacy } = require('../signIn/GoogleSignin');
    await expect(legacy.getTokens({ recover: false })).rejects.toThrow(
      /unsupported/i,
    );
  });
});

it('keeps recovery enabled by default', async () => {
  await expect(GoogleSignin.getTokens()).resolves.toMatchObject({
    accessToken: 'interactive',
  });
});
