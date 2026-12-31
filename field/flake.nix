{
  description = "The field behind louds.net, in Blood, as a WebAssembly module";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    blood-nix = {
      url = "github:grisetio/blood-nix";
      inputs.nixpkgs.follows = "nixpkgs";
    };
  };

  outputs =
    {
      self,
      nixpkgs,
      blood-nix,
    }:
    let
      inherit (nixpkgs) lib;
      forAllSystems = lib.genAttrs (builtins.attrNames blood-nix.packages);
    in
    {
      packages = forAllSystems (system: {
        default = blood-nix.lib.${system}.buildBloodPackage {
          pname = "veins";
          version = "1.0.0";
          src = ./.;
          target = "wasm32-unknown-unknown";
          emit = "cdylib";
          doLint = true;
        };
      });

      checks = forAllSystems (system: {
        inherit (self.packages.${system}) default;
      });

      devShells = forAllSystems (system: {
        default = blood-nix.lib.${system}.mkDevShell {
          src = ./.;
          # Apple's clang and SDK: with Nix's, the sanitizers crash and Blood's
          # `ui` package does not compile.
          shellHook = lib.optionalString (lib.hasSuffix "-darwin" system) ''
            unset SDKROOT DEVELOPER_DIR
            export BLOOD_CC=/usr/bin/clang
            DEVELOPER_DIR="$(/usr/bin/xcode-select -p)"
            export DEVELOPER_DIR
          '';
        };
      });
    };
}
