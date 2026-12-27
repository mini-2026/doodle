.class public final Lcom/dlsdml99/doodle/J;
.super Ljava/lang/Object;
.source "J.java"

# 앱 안 업데이트 연결 (JS: window.DoodleUpd). 저장소 주소는 고정이라 웹 쪽에서 바꿀 수 없음
# installUpdate() : 앱 안에서 받아 설치 (안드로이드 7 미만은 설치 화면이 받은 파일을 못 열어서 브라우저로)
# updateInBrowser() : 브라우저로 받기
# canInstall() : 앱 안 설치를 쓸 수 있는지

.field final a:Lcom/dlsdml99/doodle/MainActivity;
.field final w:Landroid/webkit/WebView;


.method public constructor <init>(Lcom/dlsdml99/doodle/MainActivity;Landroid/webkit/WebView;)V
    .locals 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V
    iput-object p1, p0, Lcom/dlsdml99/doodle/J;->a:Lcom/dlsdml99/doodle/MainActivity;
    iput-object p2, p0, Lcom/dlsdml99/doodle/J;->w:Landroid/webkit/WebView;
    return-void
.end method






.method public updateInBrowser()V
    .locals 2
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation
    iget-object v0, p0, Lcom/dlsdml99/doodle/J;->a:Lcom/dlsdml99/doodle/MainActivity;
    const-string v1, "mini-2026/doodle"
    invoke-static {v0, v1}, Lupd/U;->browser(Landroid/app/Activity;Ljava/lang/String;)V
    return-void
.end method

.method public keepOn(Z)V
    .locals 2
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation

    iget-object v0, p0, Lcom/dlsdml99/doodle/J;->a:Lcom/dlsdml99/doodle/MainActivity;

    new-instance v1, Lcom/dlsdml99/doodle/KeepOn;

    invoke-direct {v1, v0, p1}, Lcom/dlsdml99/doodle/KeepOn;-><init>(Landroid/app/Activity;Z)V

    invoke-virtual {v0, v1}, Landroid/app/Activity;->runOnUiThread(Ljava/lang/Runnable;)V

    return-void
.end method
