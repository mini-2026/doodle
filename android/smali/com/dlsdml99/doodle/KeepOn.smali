.class public final Lcom/dlsdml99/doodle/KeepOn;
.super Ljava/lang/Object;

# interfaces
.implements Ljava/lang/Runnable;

# 화면 켜 두기 켜고 끄기 (창 설정이라 화면 스레드에서 실행)
.field private final a:Landroid/app/Activity;

.field private final on:Z

.method public constructor <init>(Landroid/app/Activity;Z)V
    .locals 0

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Lcom/dlsdml99/doodle/KeepOn;->a:Landroid/app/Activity;

    iput-boolean p2, p0, Lcom/dlsdml99/doodle/KeepOn;->on:Z

    return-void
.end method

.method public run()V
    .locals 2

    iget-object v0, p0, Lcom/dlsdml99/doodle/KeepOn;->a:Landroid/app/Activity;

    invoke-virtual {v0}, Landroid/app/Activity;->getWindow()Landroid/view/Window;

    move-result-object v0

    const/16 v1, 0x80

    iget-boolean p0, p0, Lcom/dlsdml99/doodle/KeepOn;->on:Z

    if-eqz p0, :cond_0

    invoke-virtual {v0, v1}, Landroid/view/Window;->addFlags(I)V

    return-void

    :cond_0
    invoke-virtual {v0, v1}, Landroid/view/Window;->clearFlags(I)V

    return-void
.end method
