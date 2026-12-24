package com.adhkar.app.wear;

import android.app.Dialog;
import android.content.Context;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.GradientDrawable;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.widget.AbsListView;
import android.widget.BaseAdapter;
import android.widget.FrameLayout;
import android.widget.ListView;
import android.widget.TextView;

import java.util.List;

/**
 * Full-screen list for round watches. A platform AlertDialog lays its rows out in a rectangle, so a
 * round screen cuts the title and the row text. Here every row is scaled until all four of its
 * corners lie inside the circle, and the list always settles with one row in the middle.
 */
final class RoundPicker extends Dialog {
    interface OnPick { void pick(int index); }

    private static final int ROW_W = RoundFit.ROW_W, ROW_H = RoundFit.ROW_H, HEAD_W = RoundFit.HEAD_W,
            HEAD_H = RoundFit.HEAD_H, GAP = RoundFit.GAP, EDGE = RoundFit.EDGE;
    private final ListView list;
    private final float dp;
    private final boolean round;
    private int scrollState = AbsListView.OnScrollListener.SCROLL_STATE_IDLE;
    private final Runnable settle = this::settle;
    private final Typeface face;
    private int middle = 1;

    RoundPicker(Context c, String title, List<String> labels, List<String> notes, int current, OnPick onPick) {
        super(c, android.R.style.Theme_DeviceDefault_NoActionBar);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        dp = c.getResources().getDisplayMetrics().density;
        face = c.getResources().getFont(R.font.quicksand_bold);
        round = c.getResources().getConfiguration().isScreenRound();
        list = new ListView(c);
        // The first and the last row can both reach the middle of the screen.
        int side = Math.round((c.getResources().getDisplayMetrics().heightPixels - ROW_H * dp) / 2f), head = Math.round((HEAD_H + GAP) * dp);
        list.setPadding(0, Math.max(0, side - head), 0, side);
        list.setBackgroundColor(Color.BLACK);
        list.setClipToPadding(false);
        list.setDivider(new ColorDrawable(Color.TRANSPARENT));
        list.setDividerHeight(Math.round(GAP * dp));
        list.setSelector(new ColorDrawable(Color.TRANSPARENT));
        list.setOverScrollMode(View.OVER_SCROLL_NEVER);
        list.setVerticalScrollBarEnabled(true);
        list.setAdapter(new BaseAdapter() {
            @Override public int getCount() { return labels.size() + 1; }
            @Override public Object getItem(int i) { return i; }
            @Override public long getItemId(int i) { return i; }
            @Override public int getViewTypeCount() { return 2; }
            @Override public int getItemViewType(int i) { return i == 0 ? 0 : 1; }
            @Override public boolean areAllItemsEnabled() { return false; }
            @Override public boolean isEnabled(int i) { return i > 0; }
            @Override public View getView(int i, View old, ViewGroup parent) {
                FrameLayout row = old == null ? row(i == 0, notes != null) : (FrameLayout) old;
                TextView label = (TextView) row.getChildAt(0);
                if (i == 0) label.setText(title);
                else {
                    label.setText(labels.get(i - 1));
                    if (notes != null) ((TextView) row.getChildAt(1)).setText(notes.get(i - 1));
                }
                if (i > 0) label.setTextColor(i - 1 == current ? 0xFFF1D59E : 0xFFF5F0E7);
                return row;
            }
        });
        // The first choice opens in the middle, with the title whole above it. Before its first
        // measure the list does not count its own padding, so the offset is from the screen's edge.
        list.setSelectionFromTop(1, side);
        list.setOnItemClickListener((p, v, i, id) -> {
            if (i == 0) return;
            onPick.pick(i - 1);
            dismiss();
        });
        list.setOnScrollListener(new AbsListView.OnScrollListener() {
            @Override public void onScrollStateChanged(AbsListView v, int state) {
                scrollState = state;
                later();
            }
            @Override public void onScroll(AbsListView v, int first, int visible, int total) {
                fit();
                later();
            }
        });
        setContentView(list);
        Window w = getWindow();
        if (w != null) {
            w.setBackgroundDrawable(new ColorDrawable(Color.BLACK));
            w.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
        }
        list.setFocusable(true);
        list.setFocusableInTouchMode(true);
        list.requestFocus();
    }

    private FrameLayout row(boolean head, boolean noted) {
        Context c = getContext();
        TextView t = new TextView(c);
        t.setGravity(Gravity.CENTER);
        // A long name takes a second line; none is ever cut short.
        t.setMaxLines(noted && !head ? 1 : 2);
        t.setLineSpacing(0f, 0.92f);
        t.setEllipsize(TextUtils.TruncateAt.END);
        t.setIncludeFontPadding(false);
        t.setTypeface(face);
        // Follows the text size chosen on the watch, then steps down only as far as the row needs.
        t.setAutoSizeTextTypeUniformWithConfiguration(head || noted ? 11 : 10, head ? 14 : 16, 1, TypedValue.COMPLEX_UNIT_SP);
        if (head) {
            t.setTextColor(0xFFF1D59E);
            t.setAccessibilityHeading(true);
        } else {
            GradientDrawable pill = new GradientDrawable();
            pill.setCornerRadius(ROW_H * dp / 2f);
            pill.setColor(0xFF1D1B18);
            t.setBackground(pill);
            int side = Math.round(14 * dp);
            t.setPadding(side, 0, side, noted ? Math.round(22 * dp) : 0);
            if (noted) t.setGravity(Gravity.CENTER_HORIZONTAL | Gravity.BOTTOM);
        }
        FrameLayout box = new FrameLayout(c);
        box.setLayoutParams(new AbsListView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, Math.round((head ? HEAD_H : ROW_H) * dp)));
        box.addView(t, new FrameLayout.LayoutParams(Math.round((head ? HEAD_W : ROW_W) * dp), ViewGroup.LayoutParams.MATCH_PARENT, Gravity.CENTER));
        if (noted && !head) {
            TextView n = new TextView(c);
            n.setTypeface(face);
            n.setIncludeFontPadding(false);
            n.setGravity(Gravity.CENTER);
            n.setMaxLines(1);
            n.setEllipsize(TextUtils.TruncateAt.END);
            n.setAutoSizeTextTypeUniformWithConfiguration(10, 13, 1, TypedValue.COMPLEX_UNIT_SP);
            n.setTextColor(0xFFACA79D);
            FrameLayout.LayoutParams at = new FrameLayout.LayoutParams(Math.round((ROW_W - 44) * dp), Math.round(17 * dp), Gravity.CENTER_HORIZONTAL | Gravity.TOP);
            at.topMargin = Math.round(28 * dp);
            box.addView(n, at);
        }
        return box;
    }

    private void fit() {
        float mid = list.getHeight() / 2f, near = Float.MAX_VALUE, r = Math.min(list.getWidth(), list.getHeight()) / 2f - EDGE * dp;
        int at = middle;
        for (int i = 0; i < list.getChildCount(); i++) {
            View v = list.getChildAt(i);
            float off = Math.abs((v.getTop() + v.getBottom()) / 2f - mid);
            if (off < near && list.getFirstVisiblePosition() + i > 0) { near = off; at = list.getFirstVisiblePosition() + i; }
            float w = (list.getFirstVisiblePosition() + i == 0 ? HEAD_W : ROW_W) * dp, h = v.getHeight();
            boolean below = v.getTop() + h / 2f >= mid;
            float s = !round ? 1f : RoundFit.scaleInCircle(w, h, below ? v.getTop() - mid : mid - v.getBottom(), r);
            v.setPivotX(v.getWidth() / 2f);
            v.setPivotY(below ? 0 : h);
            v.setScaleX(s);
            v.setScaleY(s);
            // Gone before its text would be too small to read.
            v.setAlpha(Math.max(0f, Math.min(1f, (s - 0.62f) / 0.12f)));
        }
        if (at != middle) {
            middle = at;
            list.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);
        }
    }

    private void later() {
        list.removeCallbacks(settle);
        if (scrollState == AbsListView.OnScrollListener.SCROLL_STATE_IDLE) list.postDelayed(settle, 140);
    }

    private void settle() {
        float mid = list.getHeight() / 2f, best = Float.MAX_VALUE;
        for (int i = 0; i < list.getChildCount(); i++) {
            if (list.getFirstVisiblePosition() + i == 0) continue;
            View v = list.getChildAt(i);
            float off = (v.getTop() + v.getBottom()) / 2f - mid;
            if (Math.abs(off) < Math.abs(best)) best = off;
        }
        if (best != Float.MAX_VALUE && Math.abs(best) >= 2f) list.smoothScrollBy(Math.round(best), 160);
    }
}
