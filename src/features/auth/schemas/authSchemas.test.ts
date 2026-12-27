import { forgotPasswordFormSchema, loginFormSchema, twoFactorCodeSchema } from './authSchemas';

const messagesOf = (result: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) =>
  Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]),
  );

describe('loginFormSchema', () => {
  it('normalise l’adresse et accepte des identifiants renseignés', () => {
    expect(
      loginFormSchema.parse({ email: '  awa@example.test ', password: 'x', remember: true }),
    ).toEqual({
      email: 'awa@example.test',
      password: 'x',
      remember: true,
    });
  });

  it('signale les champs vides et l’adresse invalide par des clés de traduction', () => {
    expect(
      messagesOf(loginFormSchema.safeParse({ email: '', password: '', remember: true })),
    ).toEqual({
      email: 'auth:validation.required',
      password: 'auth:validation.required',
    });
    expect(
      messagesOf(loginFormSchema.safeParse({ email: 'awa', password: 'x', remember: true })),
    ).toEqual({
      email: 'auth:validation.email',
    });
  });
});

describe('forgotPasswordFormSchema et twoFactorCodeSchema', () => {
  it('valide l’adresse électronique', () => {
    expect(forgotPasswordFormSchema.safeParse({ email: 'awa@example.test' }).success).toBe(true);
    expect(forgotPasswordFormSchema.safeParse({ email: 'awa' }).success).toBe(false);
  });

  it('exige un code à six chiffres', () => {
    expect(twoFactorCodeSchema.safeParse({ code: '123456' }).success).toBe(true);
    expect(messagesOf(twoFactorCodeSchema.safeParse({ code: '12345a' }))).toEqual({
      code: 'auth:validation.twoFactorCode',
    });
  });
});
