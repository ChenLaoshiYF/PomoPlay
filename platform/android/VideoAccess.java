package cn.yifan.pomoplay;
import android.Manifest;
import android.content.pm.PackageManager;
import android.webkit.PermissionRequest;

// System authorization precedes getUserMedia. A foreground request is only
// valid for the initiated desk session and can grant one video-only stream.
final class VideoAccess {
    static final int REQUEST = 403;
    private final MainActivity owner;
    private int pending;
    private boolean approved,permit;
    VideoAccess(MainActivity activity) { owner = activity; }

    void begin(int token) {
        if (token<=0||!owner.activePage()) return;
        pending = token;
        permit = false;
        if (owner.checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED) {
            approved=true;
            resume();
        } else try {owner.requestPermissions(new String[]{Manifest.permission.CAMERA}, REQUEST);}
        catch (RuntimeException unavailable) { deny(); }
    }
    void result(int[] status) {
        if (pending == 0) return;
        if (status.length != 1 || status[0] != PackageManager.PERMISSION_GRANTED) { deny(); return; }
        approved = true;
        resume();
    }
    void resume() {
        if (pending==0 || !approved || !owner.activePage()) return;
        int token = pending;
        pending = 0;
        approved = false;
        permit = true;
        owner.reportCamera(token,true);
    }
    void deny() {
        if (pending!=0)owner.reportCamera(pending,false);
        permit=false;
        approved=false;
        pending=0;
    }
    void receive(PermissionRequest request) {
        String[] resources = request.getResources();
        if (!owner.activePage() || !permit || resources.length != 1 ||
            !PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resources[0]) ||
            !"https".equals(request.getOrigin().getScheme()) ||
            !"pomoplay.invalid".equals(request.getOrigin().getHost()) ||
            owner.checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED) {
            request.deny(); return;
        }
        permit=false;
        request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
    }
    void cancelled(PermissionRequest request) { permit=false; }
}
