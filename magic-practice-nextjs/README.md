# Magic Practice

마술 연습 기록 웹앱. 3분 타이머 + 세트 카운트 + 레벨 시스템 + 픽셀 마술사.

---

## 🚀 배포하기 (터미널 없이, 클릭만으로)

### 0단계: 준비물

- **GitHub 계정** (없으면 [github.com](https://github.com) 가입, 5분)
- **Vercel 계정** (없으면 [vercel.com](https://vercel.com) 가입 → GitHub로 로그인 권장)

둘 다 무료.

---

### 1단계: GitHub에 코드 올리기

1. [github.com](https://github.com) 로그인 후 우측 상단 **`+`** → **`New repository`** 클릭
2. Repository 이름: `magic-practice` (아무거나 OK)
3. **Public** 선택 (Private이어도 Vercel 연결 가능)
4. 다른 옵션은 기본값 유지 → **`Create repository`** 클릭
5. 새 화면에서 **`uploading an existing file`** 링크 클릭
6. 이 `magic-practice-nextjs` 폴더 안의 **모든 파일을 통째로 드래그&드롭** 업로드
   - ⚠️ `node_modules` 폴더는 업로드하지 마세요 (없어야 정상)
7. 아래 **`Commit changes`** 버튼 클릭

✅ 코드가 GitHub에 올라갔습니다.

---

### 2단계: Vercel에서 배포

1. [vercel.com](https://vercel.com) 로그인 → 대시보드
2. **`Add New...`** → **`Project`** 클릭
3. GitHub 계정 연동 (처음이면 권한 승인 화면 뜸)
4. 방금 만든 `magic-practice` 저장소 옆 **`Import`** 클릭
5. 설정 화면이 나옵니다 — **기본값 그대로** 두고 맨 아래 **`Deploy`** 클릭
6. 1~2분 기다리면 🎉 배포 완료
7. 자동으로 받게 되는 주소: `magic-practice-xxx.vercel.app`

✅ 이 주소를 친구한테 보내면 끝!

---

### 3단계 (선택): 주소를 더 예쁘게

Vercel 프로젝트 대시보드 → **`Settings`** → **`Domains`** 에서:

- **무료**: `magic-practice.vercel.app` 같은 이름으로 변경 (이미 누가 쓰고 있으면 다른 이름)
- **유료 (연 1-2만원)**: `magicpractice.com` 같은 본인 도메인 연결 (가비아/Namecheap 등에서 구매)

---

## 🛠 코드 수정 후 다시 배포하기

GitHub에서 파일을 수정/추가하면 **Vercel이 자동으로 감지해서 재배포**합니다. 별도 액션 필요 없음.

---

## 📂 폴더 구조

```
magic-practice-nextjs/
├── package.json          ← 의존성 정의
├── next.config.mjs       ← Next.js 설정
├── .gitignore           
├── app/
│   ├── layout.js         ← 폰트, 메타데이터
│   └── page.jsx          ← 메인 컴포넌트 (전체 앱 코드)
└── README.md             ← 이 파일
```

---

## 다음 단계 (Phase 2 이후)

현재는 **브라우저 로컬 저장(localStorage)** 기반이라 기기 간 동기화 안 됨.

다음 단계로 추가할 것들:
- Supabase 연결 (DB + 로그인)
- Google 로그인
- 카카오 로그인  
- 친구 리더보드
- PWA (홈화면에 설치)
- 앱스토어 등록

준비되면 Claude한테 다시 물어보세요.
