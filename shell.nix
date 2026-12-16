{ pkgs ? import <nixpkgs> {} }:

pkgs.mkShell {
  packages = with pkgs; [
    bun
  ];

  LD_LIBRARY_PATH = pkgs.lib.makeLibraryPath [ pkgs.stdenv.cc.cc.lib ];

  shellHook = ''
    export NEXT_TELEMETRY_DISABLED=1
    echo "Blogsite Nix Shell (Bun $(bun --version))"
    echo "Commands:"
    echo "  bun run dev    - Start dev server at http://localhost:3000"
    echo "  bun run build  - Build static site + Pagefind index into ./out"
    echo "  bun run check  - Type-check TypeScript"
    echo ""
    echo "See GUIDE.md for how to write posts, images, galleries, and videos."
  '';
}
