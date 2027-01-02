# publish-update.mjs

스토어 앱(채널 `production`)에 EAS Update를 내보내고, 그 묶음의 소스맵을 Sentry에 올린다.

## 호출

`apps/mobile`에서:

```
yarn update:production "<업데이트 메시지>"
```

- `<업데이트 메시지>`: 필수. EAS 대시보드의 업데이트 목록에 그대로 보인다

소스맵만 올린다:

```
yarn update:production --sourcemaps-only
```

## 전제

- `apps/mobile/.env.local`에 `SENTRY_AUTH_TOKEN`이 있어야 한다. 값은 Sentry의 Organization Token이다
- `eas login`이 되어 있어야 한다
- 앱 `version`이 바뀌지 않은 빌드에만 닿는다. 네이티브 코드가 바뀌었으면 새 빌드를 만든다

## 순서와 출력

1. `eas update --channel production --environment production --platform android`: 출력의 `Update group ID`와 `EAS Dashboard` 주소가 이 업데이트를 가리킨다
2. `dist`의 소스맵 업로드: 성공하면 `✅ Uploaded bundles and sourcemaps to Sentry successfully.`가 찍힌다

## 실패할 때

- 메시지, sentry-cli 실행 파일, `SENTRY_AUTH_TOKEN` 중 하나라도 없으면 아무것도 내보내지 않고 exit 1로 끝난다
- 1단계가 실패하면 그 exit code로 끝난다
- 2단계만 실패하면 같은 업데이트가 두 번 나가지 않게 `--sourcemaps-only`로 다시 실행한다

## 되돌리기

방금 내보낸 업데이트를 거두고 APK에 들어 있던 번들로 돌아가려면 `apps/mobile`에서:

```
yarn eas update:roll-back-to-embedded --channel production --runtime-version <앱 version> --platform android --message "<사유>" --non-interactive
```

폰은 앱을 켤 때 새 업데이트를 받고, 그다음 켤 때 적용한다.
