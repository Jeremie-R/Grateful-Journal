package com.roberrini.grateful;

/** The drawings from src/lib/art.ts. Written by scripts/art.ts: change them there. */
final class Art {
    static final int INK = 0xFF1B2540;
    /** Stands for whatever colour a character is drawn in. */
    static final int BODY = 1;
    static final int[] MOOD_COLORS = {0xFFF4688A, 0xFF9B7DF0, 0xFF58A6F5, 0xFFFFBC38, 0xFF45C48A};

    static final String WINDOW = "M0 50A50 50 0 0 1 100 50V106A14 14 0 0 1 86 120H14A14 14 0 0 1 0 106Z";
    static final String TRIANGLE = "M5.2 47A34.1 34.1 0 0 1 47 5.2L170.7 38.3A34.1 34.1 0 0 1 186 95.4L95.4 186A34.1 34.1 0 0 1 38.3 170.7Z";
    /** The triangle's "new entry" bubble. */
    static final float PLUS_X = 71.3f;
    static final float PLUS_Y = 161.9f;
    static final float PLUS_RADIUS = 21f;
    static final String PLUS = "M62.3 161.9H80.3M71.3 152.9V170.9";
    static final float PLUS_WIDTH = 4.6f;

    static final float CHARACTER_WIDTH = 120;
    static final float CHARACTER_HEIGHT = 126;
    static final Shape[][] CHARACTERS = {
            {
                    new Shape("M46 112V122H39M74 112V122H81M17 88C8 90 7 97 9 103M103 88C112 90 113 97 111 103", 0, INK, 4.5f),
                    new Shape("M16 100C8 70 28 62 34 46C42 24 78 22 86 46C92 62 112 70 104 100C101 116 19 116 16 100Z", BODY, 0, 0f),
                    new Shape("M38 70C41 74 47 74 50 70M70 70C73 74 79 74 82 70M37 58L47 53M83 58L73 53M49 90C55 83 65 83 71 90", 0, INK, 4.5f),
                    new Shape("M84 78C88 84 89 87 85 89C81 91 78 85 84 78Z", 0xFFFFFFFF, 0, 0f),
            },
            {
                    new Shape("M48 112V122H41M72 112V122H79M19 84C11 88 10 94 12 101M101 84C109 88 110 94 108 101", 0, INK, 4.5f),
                    new Shape("M66 14C72 42 101 54 101 82C101 104 83 114 60 114C37 114 19 104 19 82C19 54 52 46 66 14Z", BODY, 0, 0f),
                    new Shape("M37 79L50 75M70 75L83 79M52 94C57 89 63 89 68 94", 0, INK, 4.5f),
                    new Shape("M41 80A4 4 0 0 0 49 78ZM71 78A4 4 0 0 0 79 80Z", INK, 0, 0f),
            },
            {
                    new Shape("M48 112V122H41M72 112V122H79M17 80C9 83 8 89 9 95M103 80C111 83 112 89 111 95", 0, INK, 4.5f),
                    new Shape("M53 32H67A36 36 0 0 1 103 68V78A36 36 0 0 1 67 114H53A36 36 0 0 1 17 78V68A36 36 0 0 1 53 32Z", BODY, 0, 0f),
                    new Shape("M39.5 68a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0ZM71.5 68a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", INK, 0, 0f),
                    new Shape("M50 86H70", 0, INK, 4.5f),
            },
            {
                    new Shape("M49 108V122H42M71 108V122H78M20 78C10 76 8 69 8 62M100 78C110 76 112 69 112 62", 0, INK, 4.5f),
                    new Shape("M73 66a18 18 0 1 0 36 0a18 18 0 1 0 -36 0ZM63.900000000000006 87.9a18 18 0 1 0 36 0a18 18 0 1 0 -36 0ZM42 97a18 18 0 1 0 36 0a18 18 0 1 0 -36 0ZM20.1 87.9a18 18 0 1 0 36 0a18 18 0 1 0 -36 0ZM11 66a18 18 0 1 0 36 0a18 18 0 1 0 -36 0ZM20.1 44.1a18 18 0 1 0 36 0a18 18 0 1 0 -36 0ZM42 35a18 18 0 1 0 36 0a18 18 0 1 0 -36 0ZM63.900000000000006 44.1a18 18 0 1 0 36 0a18 18 0 1 0 -36 0ZM24 66a36 36 0 1 0 72 0a36 36 0 1 0 -72 0Z", BODY, 0, 0f),
                    new Shape("M41.5 62a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0ZM69.5 62a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z", INK, 0, 0f),
                    new Shape("M48 75C54 84 66 84 72 75", 0, INK, 4.5f),
            },
            {
                    new Shape("M46 108L42 122H35M74 108L78 122H85", 0, INK, 4.5f),
                    new Shape("M60 24L75.3 47L101.8 54.4L84.7 76L85.9 103.6L60 94L34.1 103.6L35.3 76L18.2 54.4L44.7 47Z", BODY, BODY, 20f),
                    new Shape("M41 64C43 58 50 58 52 64M68 64C70 58 77 58 79 64", 0, INK, 4.5f),
                    new Shape("M47 73H73C73 93 47 93 47 73Z", INK, 0, 0f),
                    new Shape("M53 84C57 81 63 81 67 84C63 89 57 89 53 84Z", 0xFFF4688A, 0, 0f),
            },
    };

    static final class Shape {
        final String path;
        /** 0 for none. */
        final int fill;
        final int stroke;
        final float width;

        Shape(String path, int fill, int stroke, float width) {
            this.path = path;
            this.fill = fill;
            this.stroke = stroke;
            this.width = width;
        }
    }
}
