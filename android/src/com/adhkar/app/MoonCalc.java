package com.adhkar.app;

/** Same periodic terms, epoch, parallax and bright limb as web/js/moon.js. */
public final class MoonCalc {
    private static final double R = Math.PI / 180;
    private static double sin(double a) { return Math.sin(a * R); }
    private static double cos(double a) { return Math.cos(a * R); }
    private static double atan(double y, double x) { return Math.atan2(y, x) / R; }
    private static double asin(double x) { return Math.asin(Math.max(-1,Math.min(1,x))) / R; }
    private static final int[][] LR = {
      {0, 0, 1, 0, 6288774, -20905355},
      {2, 0, -1, 0, 1274027, -3699111},
      {2, 0, 0, 0, 658314, -2955968},
      {0, 0, 2, 0, 213618, -569925},
      {0, 1, 0, 0, -185116, 48888},
      {0, 0, 0, 2, -114332, -3149},
      {2, 0, -2, 0, 58793, 246158},
      {2, -1, -1, 0, 57066, -152138},
      {2, 0, 1, 0, 53322, -170733},
      {2, -1, 0, 0, 45758, -204586},
      {0, 1, -1, 0, -40923, -129620},
      {1, 0, 0, 0, -34720, 108743},
      {0, 1, 1, 0, -30383, 104755},
      {2, 0, 0, -2, 15327, 10321},
      {0, 0, 1, 2, -12528, 0},
      {0, 0, 1, -2, 10980, 79661},
      {4, 0, -1, 0, 10675, -34782},
      {0, 0, 3, 0, 10034, -23210},
      {4, 0, -2, 0, 8548, -21636},
      {2, 1, -1, 0, -7888, 24208},
      {2, 1, 0, 0, -6766, 30824},
      {1, 0, -1, 0, -5163, -8379},
      {1, 1, 0, 0, 4987, -16675},
      {2, -1, 1, 0, 4036, -12831},
      {2, 0, 2, 0, 3994, -10445},
      {4, 0, 0, 0, 3861, -11650},
      {2, 0, -3, 0, 3665, 14403}
    }, B = {
      {0, 0, 0, 1, 5128122},
      {0, 0, 1, 1, 280602},
      {0, 0, 1, -1, 277693},
      {2, 0, 0, -1, 173237},
      {2, 0, -1, 1, 55413},
      {2, 0, -1, -1, 46271},
      {2, 0, 0, 1, 32573},
      {0, 0, 2, 1, 17198},
      {2, 0, 1, -1, 9266},
      {0, 0, 2, -1, 8822},
      {2, -1, 0, -1, 8216},
      {2, 0, -2, -1, 4324},
      {2, 0, 1, 1, 4200}
    };
    public final double lit, turn, shade, north, altitude, sunAlt;
    public MoonCalc(long ms, double lat, double lng) {
        double d = ms / 86400000.0 - 10957.5, T = (d + 69.0/86400) / 36525;
        double L = 218.3164477 + 481267.88123421*T - .0015786*T*T;
        double D = 297.8501921 + 445267.1114034*T - .0018819*T*T;
        double M = 357.5291092 + 35999.0502909*T, m = 134.9633964 + 477198.8675055*T + .0087414*T*T;
        double F = 93.272095 + 483202.0175233*T - .0036539*T*T, E = 1 - .002516*T;
        double a1 = 119.75 + 131.849*T, a3 = 313.45 + 481266.484*T;
        double l = 3958*sin(a1) + 1962*sin(L-F), r = 0;
        double b = -2235*sin(L)+382*sin(a3)+175*sin(a1-F)+175*sin(a1+F)+127*sin(L-m)-115*sin(L+m);
        for (int[] t : LR) {
            double a=t[0]*D+t[1]*M+t[2]*m+t[3]*F, e=t[1]==0?1:E;
            l+=e*t[4]*sin(a); r+=e*t[5]*cos(a);
        }
        for (int[] t : B) b+=(t[1]==0?1:E)*t[4]*sin(t[0]*D+t[1]*M+t[2]*m+t[3]*F);
        double lon=L+l/1e6, beta=b/1e6, km=385000.56+r/1000, e=23.439291-.0130042*T;
        double ra=atan(sin(lon)*cos(e)-Math.tan(beta*R)*sin(e),cos(lon));
        double dec=asin(sin(beta)*cos(e)+cos(beta)*sin(e)*sin(lon));
        double g=357.52911+35999.05029*T;
        double sl=280.46646+36000.76983*T+(1.914602-.004817*T)*sin(g)+.019993*sin(2*g)+.000289*sin(3*g);
        double sr=atan(sin(sl)*cos(e),cos(sl)), sd=asin(sin(e)*sin(sl));
        double sk=149597871*(1.00014-.01671*cos(g)-.00014*cos(2*g));
        double cp=sin(sd)*sin(dec)+cos(sd)*cos(dec)*cos(sr-ra);
        double psi=Math.acos(Math.max(-1,Math.min(1,cp)));
        lit=(1+Math.cos(Math.atan2(sk*Math.sin(psi),km-sk*cp)))/2;
        turn=((lon-sl)%360+360)%360;
        double sid=280.46061837+360.98564736629*d+lng, h=sid-ra;
        double alt=asin(sin(lat)*sin(dec)+cos(lat)*cos(dec)*cos(h));
        altitude=alt-asin(6378.14/km*cos(alt));
        sunAlt=asin(sin(lat)*sin(sd)+cos(lat)*cos(sd)*cos(sid-sr));
        north=atan(sin(h), Math.tan(lat*R)*cos(dec)-sin(dec)*cos(h));
        shade=north-atan(cos(sd)*sin(sr-ra),sin(sd)*cos(dec)-cos(sd)*sin(dec)*cos(sr-ra))-90;
    }
}
