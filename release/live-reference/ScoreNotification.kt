// Reference only. Android 8+ with compileSdk 36. No manifest entry or receiver installed.
package com.seventhreehub.preview

import android.Manifest
import android.app.*
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build

// Supply immutable app-scoped intents for the fixture and a non-exported unpin receiver.
// The caller must serialise accepted snapshots and persist cancellation before clearing.
class ScoreNotification(private val context: Context, private val icon: Int) {
    private val manager = context.getSystemService(NotificationManager::class.java)
    private val channel = "followed_score_silent"
    private val id = 73

    // One instance per explicit subscription. Commands serialised by the bridge.
    private var active: String? = null
    private var retired = false
    private var lastRevision = -1L
    private var lastDeadline = 0L
    private var lastScore = ""
    private var labels: Pair<String, String>? = null

    fun clear(fixture: String) {
        if (active != null && active != fixture) return
        retired = true
        manager.cancel(fixture, id)
    }

    fun update(fixture: String, first: String, second: String, score: String, official: Boolean,
               revision: Long, deadline: Long, open: PendingIntent, unpin: PendingIntent) {
        if (retired || (active != null && active != fixture) || revision < lastRevision) return
        if (active != null && (labels != (first to second) ||
            lastDeadline * 1000L <= System.currentTimeMillis() ||
            (revision == lastRevision && (score != lastScore || official)))) {
            clear(fixture)
            return
        }
        if (revision == lastRevision && lastDeadline == deadline) return
        val remaining = deadline * 1000L - System.currentTimeMillis()
        if (remaining <= 0 || !manager.areNotificationsEnabled() ||
            (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(
                Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)) {
            clear(fixture)
            return
        }
        val config = NotificationChannel(channel, "Followed scores", NotificationManager.IMPORTANCE_LOW)
        config.setSound(null, null)
        config.enableVibration(false)
        config.setShowBadge(false)
        manager.createNotificationChannel(config)
        val builder = Notification.Builder(context, channel)
            .setSmallIcon(icon).setContentTitle("${first.take(3).uppercase()}  $score  ${second.take(3).uppercase()}")
            .setContentText("$first v $second")
            .setSubText(if (official) "Official result" else "Live · provisional")
            .setVisibility(Notification.VISIBILITY_PRIVATE)
            .setContentIntent(open).setDeleteIntent(unpin).setOnlyAlertOnce(true)
            .setOngoing(!official).setTimeoutAfter(remaining)
        if (!official) {
            builder.addAction(Notification.Action.Builder(null as android.graphics.drawable.Icon?, "Unpin", unpin).build())
            if (Build.VERSION.SDK_INT >= 36 && manager.canPostPromotedNotifications()) {
                builder.setRequestPromotedOngoing(true)
                if (score.length <= 7) builder.setShortCriticalText(score)
            }
        }
        manager.notify(fixture, id, builder.build())
        active = fixture
        retired = official
        labels = first to second
        lastRevision = revision
        lastDeadline = deadline
        lastScore = score
    }
}
